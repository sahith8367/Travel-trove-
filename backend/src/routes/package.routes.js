import { Router } from 'express';
import { body } from 'express-validator';
import {
  getPackagesByDestination,
  getPackageById,
  createPackage,
  updatePackage,
  deletePackage,
} from '../controllers/packageController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import adminMiddleware from '../middleware/adminMiddleware.js';

const router = Router();

const pkgRules = [
  body('destinationId')
    .notEmpty()
    .isMongoId()
    .withMessage('A valid destinationId is required.'),
  body('title').trim().notEmpty().withMessage('Title is required.'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number.'),
  body('durationDays')
    .optional()
    .isInt({ min: 1 })
    .withMessage('durationDays must be a positive integer.'),
  body('inclusions').optional().isArray().withMessage('inclusions must be an array.'),
  body('images').optional().isArray().withMessage('images must be an array.'),
];

const updatePkgRules = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty.'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a non-negative number.'),
  body('durationDays')
    .optional()
    .isInt({ min: 1 })
    .withMessage('durationDays must be a positive integer.'),
  body('inclusions').optional().isArray().withMessage('inclusions must be an array.'),
  body('images').optional().isArray().withMessage('images must be an array.'),
];

// NOTE: specific route (/destination/:id) must come before the wildcard (/:id)
router.get('/destination/:destinationId', getPackagesByDestination);
router.get('/:id', getPackageById);
router.post('/', authMiddleware, adminMiddleware, pkgRules, createPackage);
router.put('/:id', authMiddleware, adminMiddleware, updatePkgRules, updatePackage);
router.delete('/:id', authMiddleware, adminMiddleware, deletePackage);

export default router;
