import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import User from '../models/User.js';
import config from '../config/index.js';
import { sendValidationError } from '../utils/helpers.js';

// ── helpers ────────────────────────────────────────────────────────────────

const COOKIE_NAME = 'refreshToken';
const DUMMY_HASH = bcrypt.hashSync('unused-dummy-password', 10);

const cookieOpts = {
  httpOnly: true,
  sameSite: 'strict',
  secure: config.env === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
};

const signAccess = (userId, role = 'user') =>
  jwt.sign({ sub: userId, role }, config.jwtSecret, { expiresIn: '15m' });

const signRefresh = (userId) =>
  jwt.sign({ sub: userId }, config.jwtRefreshSecret, { expiresIn: '7d' });

// ── controllers ────────────────────────────────────────────────────────────

export const signup = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const { name, email, phone, password } = req.body;

  const existing = await User.findOne({
    $or: [
      ...(email ? [{ email }] : []),
      ...(phone ? [{ phone }] : []),
    ],
  });
  if (existing) {
    return res.status(409).json({ message: 'An account with that email or phone already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, phone, passwordHash, role: 'user' });

  const accessToken = signAccess(user._id, user.role);
  const refreshToken = signRefresh(user._id);

  res.cookie(COOKIE_NAME, refreshToken, cookieOpts);
  return res.status(201).json({
    accessToken,
    user: { _id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role, socialOptIn: user.socialOptIn },
  });
};

export const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const { emailOrPhone, password } = req.body;

  const rawIdentifier = emailOrPhone.trim();
  const normalizedEmail = rawIdentifier.toLowerCase();

  const user = await User.findOne({
    $or: [{ email: normalizedEmail }, { phone: rawIdentifier }],
  });

  // Constant-time comparison even when user not found (timing attack mitigation).
  const passwordMatch = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);

  if (!user || !passwordMatch) {
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  const accessToken = signAccess(user._id, user.role || 'user');
  const refreshToken = signRefresh(user._id);

  res.cookie(COOKIE_NAME, refreshToken, cookieOpts);
  return res.status(200).json({
    accessToken,
    user: { _id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role || 'user', socialOptIn: user.socialOptIn },
  });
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
  const accessToken = signAccess(payload.sub, user.role || 'user');
  return res.status(200).json({ accessToken });
};

export const logout = (_req, res) => {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: 'strict', secure: config.env === 'production' });
  return res.status(200).json({ message: 'Logged out.' });
};

export const getMe = async (req, res) => {
  const user = await User.findById(req.user.sub).select('-passwordHash');
  if (!user) return res.status(404).json({ message: 'User not found.' });
  return res.status(200).json({ data: user });
};
