import User from '../models/User.js';
import { escapeRegex } from '../utils/helpers.js';

// ── GET /api/users/search?query= ───────────────────────────────────────────
export const searchUsers = async (req, res) => {
  const raw = (req.query.query ?? '').trim();
  if (!raw) return res.status(400).json({ message: 'query is required.' });

  const regex = new RegExp(escapeRegex(raw), 'i');
  const users = await User.find({
    _id: { $ne: req.user.sub },
    $or: [{ name: regex }, { email: regex }],
  })
    .select('_id name email')
    .limit(10);

  return res.status(200).json({ data: users });
};

// ── GET /api/users/me/settings ─────────────────────────────────────────────
export const getSettings = async (req, res) => {
  const user = await User.findById(req.user.sub).select('socialOptIn preferences');
  if (!user) return res.status(404).json({ message: 'User not found.' });
  return res.status(200).json({ data: { socialOptIn: user.socialOptIn, preferences: user.preferences } });
};

// ── PUT /api/users/me/settings ─────────────────────────────────────────────
export const updateSettings = async (req, res) => {
  const allowed = ['socialOptIn', 'preferences'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  if (typeof updates.socialOptIn !== 'undefined' && typeof updates.socialOptIn !== 'boolean') {
    return res.status(422).json({ message: 'socialOptIn must be a boolean.' });
  }

  const user = await User.findByIdAndUpdate(
    req.user.sub,
    { $set: updates },
    { new: true, runValidators: true }
  ).select('socialOptIn preferences');

  if (!user) return res.status(404).json({ message: 'User not found.' });
  return res.status(200).json({ data: { socialOptIn: user.socialOptIn, preferences: user.preferences } });
};
