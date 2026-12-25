import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import config from '../config/index.js';
import { assignNextAvatar } from '../helpers.js';

const COOKIE_NAME = 'refreshToken';
const DUMMY_HASH = bcrypt.hashSync('timing-safety-placeholder', 10);

const baseCookieOpts = {
  httpOnly: true,
  sameSite: 'strict',
  secure: config.env === 'production',
};
const cookieOpts = { ...baseCookieOpts, maxAge: 7 * 24 * 60 * 60 * 1000 };

const signAccess = (userId, role = 'user') =>
  jwt.sign({ sub: userId, role }, config.jwtSecret, { expiresIn: '15m' });

const signRefresh = (userId) =>
  jwt.sign({ sub: userId }, config.jwtRefreshSecret, { expiresIn: '7d' });

const authResponse = (res, status, user) => {
  const role = user.role || 'user';
  res.cookie(COOKIE_NAME, signRefresh(user._id), cookieOpts);
  return res.status(status).json({
    accessToken: signAccess(user._id, role),
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role,
      avatarUrl: user.avatarUrl,
    },
  });
};

export const signup = async (req, res) => {
  const { name, email, phone, password } = req.body;
  const existing = await User.exists({
    $or: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])],
  });
  if (existing) {
    return res.status(409).json({ message: 'An account with that email or phone already exists.' });
  }

  const [passwordHash, avatarUrl] = await Promise.all([
    bcrypt.hash(password, 10),
    assignNextAvatar(),
  ]);
  const user = await User.create({ name, email, phone, passwordHash, role: 'user', avatarUrl });
  return authResponse(res, 201, user);
};

export const login = async (req, res) => {
  const { emailOrPhone, password } = req.body;
  const raw = emailOrPhone.trim();
  const user = await User.findOne({ $or: [{ email: raw.toLowerCase() }, { phone: raw }] });

  // Constant-time compare prevents leaking whether an account exists.
  const match = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !match) {
    return res.status(401).json({ message: 'Invalid credentials.' });
  }
  return authResponse(res, 200, user);
};

export const refreshToken = async (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return res.status(401).json({ message: 'No refresh token.' });

  let payload;
  try {
    payload = jwt.verify(token, config.jwtRefreshSecret);
  } catch {
    return res.status(401).json({ message: 'Invalid or expired refresh token.' });
  }

  const user = await User.findById(payload.sub).select('role');
  if (!user) return res.status(401).json({ message: 'Invalid or expired refresh token.' });
  return res.status(200).json({ accessToken: signAccess(payload.sub, user.role || 'user') });
};

export const logout = (_req, res) => {
  res.clearCookie(COOKIE_NAME, baseCookieOpts);
  return res.status(200).json({ message: 'Logged out.' });
};

export const getMe = async (req, res) => {
  const user = await User.findById(req.user.sub).select('-passwordHash');
  if (!user) return res.status(404).json({ message: 'User not found.' });
  return res.status(200).json({ data: user });
};
