import { validationResult } from 'express-validator';
import User from '../models/User.js';
import { escapeRegex, sendValidationError } from '../utils/helpers.js';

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

// ── PUT /api/users/me ──────────────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const current = await User.findById(req.user.sub).select('-passwordHash');
  if (!current) return res.status(404).json({ message: 'User not found.' });

  const $set = {};
  const $unset = {};

  if (req.body.name !== undefined) {
    $set.name = req.body.name.trim();
  }

  let nextEmail = current.email;
  if (req.body.email !== undefined) {
    const trimmed = req.body.email.trim().toLowerCase();
    if (!trimmed) {
      nextEmail = undefined;
      $unset.email = 1;
    } else {
      const taken = await User.exists({ _id: { $ne: req.user.sub }, email: trimmed });
      if (taken) {
        return res.status(409).json({ message: 'That email address is already in use.' });
      }
      nextEmail = trimmed;
      $set.email = trimmed;
    }
  }

  let nextPhone = current.phone;
  if (req.body.phone !== undefined) {
    const trimmed = req.body.phone.trim();
    if (!trimmed) {
      nextPhone = undefined;
      $unset.phone = 1;
    } else {
      const taken = await User.exists({ _id: { $ne: req.user.sub }, phone: trimmed });
      if (taken) {
        return res.status(409).json({ message: 'That phone number is already in use.' });
      }
      nextPhone = trimmed;
      $set.phone = trimmed;
    }
  }

  if (!nextEmail && !nextPhone) {
    return res.status(422).json({ message: 'At least one of email or phone is required.' });
  }

  if (req.body.preferences !== undefined && typeof req.body.preferences === 'object' && req.body.preferences !== null) {
    const { tripType } = req.body.preferences;
    if (tripType !== undefined) $set['preferences.tripType'] = tripType || '';
  }

  const updateDoc = {};
  if (Object.keys($set).length) updateDoc.$set = $set;
  if (Object.keys($unset).length) updateDoc.$unset = $unset;

  if (!Object.keys(updateDoc).length) {
    return res.status(200).json({ data: current });
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.user.sub,
      updateDoc,
      { returnDocument: 'after', runValidators: true }
    ).select('-passwordHash');
    return res.status(200).json({ data: user, message: 'Profile updated.' });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Email or phone number is already in use.' });
    }
    throw err;
  }
};

// ── GET /api/users/me/settings ─────────────────────────────────────────────
export const getSettings = async (req, res) => {
  const user = await User.findById(req.user.sub).select('preferences');
  if (!user) return res.status(404).json({ message: 'User not found.' });
  return res.status(200).json({ data: { preferences: user.preferences } });
};

// ── PUT /api/users/me/settings ─────────────────────────────────────────────
export const updateSettings = async (req, res) => {
  const updates = {};
  if (req.body.preferences !== undefined && typeof req.body.preferences === 'object' && req.body.preferences !== null) {
    const { tripType } = req.body.preferences;
    if (tripType !== undefined) updates['preferences.tripType'] = tripType || '';
  }

  const user = await User.findByIdAndUpdate(
    req.user.sub,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  ).select('preferences');

  if (!user) return res.status(404).json({ message: 'User not found.' });
  return res.status(200).json({ data: { preferences: user.preferences } });
};
