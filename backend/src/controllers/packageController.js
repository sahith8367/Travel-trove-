import { validationResult } from 'express-validator';
import Package from '../models/Package.js';
import Destination from '../models/Destination.js';

const sendValidationError = (res, errors) =>
  res.status(422).json({ message: 'Validation failed', errors: errors.array() });

// ── GET /api/packages/destination/:destinationId ───────────────────────────
export const getPackagesByDestination = async (req, res) => {
  const { destinationId } = req.params;

  const destExists = await Destination.exists({ _id: destinationId });
  if (!destExists) return res.status(404).json({ message: 'Destination not found.' });

  const packages = await Package.find({ destinationId })
    .populate('createdBy', 'name avatarUrl')
    .sort({ price: 1 });

  return res.status(200).json({ data: packages });
};

// ── GET /api/packages/:id ──────────────────────────────────────────────────
export const getPackageById = async (req, res) => {
  const pkg = await Package.findById(req.params.id)
    .populate('destinationId', 'name country images location')
    .populate('createdBy', 'name avatarUrl');

  if (!pkg) return res.status(404).json({ message: 'Package not found.' });
  return res.status(200).json({ data: pkg });
};

// ── POST /api/packages ─────────────────────────────────────────────────────
export const createPackage = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const destExists = await Destination.exists({ _id: req.body.destinationId });
  if (!destExists) return res.status(404).json({ message: 'Destination not found.' });

  const pkg = await Package.create({ ...req.body, createdBy: req.user.sub });
  return res.status(201).json({ data: pkg });
};

// ── PUT /api/packages/:id ──────────────────────────────────────────────────
export const updatePackage = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const pkg = await Package.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!pkg) return res.status(404).json({ message: 'Package not found.' });
  return res.status(200).json({ data: pkg });
};

// ── DELETE /api/packages/:id ───────────────────────────────────────────────
export const deletePackage = async (req, res) => {
  const pkg = await Package.findByIdAndDelete(req.params.id);
  if (!pkg) return res.status(404).json({ message: 'Package not found.' });
  return res.status(200).json({ message: 'Package deleted.' });
};
