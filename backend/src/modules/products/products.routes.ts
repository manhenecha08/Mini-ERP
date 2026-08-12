import { Router } from 'express';
import { body, param } from 'express-validator';
import { Role } from '@prisma/client';
import {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  adjustStock,
} from './products.controller';
import { validate } from '../../middleware/validate';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', listProducts);
router.get('/:id', param('id').isInt(), validate, getProduct);

router.post(
  '/',
  authorize(Role.ADMIN, Role.WAREHOUSE),
  [
    body('name').isString().trim().notEmpty().withMessage('Product name is required'),
    body('sku').isString().trim().notEmpty().withMessage('SKU is required'),
    body('unitPrice').isFloat({ min: 0 }).withMessage('Unit price must be a positive number'),
    body('currentStock').optional().isInt({ min: 0 }).withMessage('Current stock must be a non-negative integer'),
    body('minStockAlert').optional().isInt({ min: 0 }).withMessage('Minimum stock alert must be non-negative'),
  ],
  validate,
  createProduct
);

router.put(
  '/:id',
  authorize(Role.ADMIN, Role.WAREHOUSE),
  [
    param('id').isInt(),
    body('name').optional().isString().trim().notEmpty(),
    body('unitPrice').optional().isFloat({ min: 0 }),
    body('minStockAlert').optional().isInt({ min: 0 }),
  ],
  validate,
  updateProduct
);

router.post(
  '/:id/stock',
  authorize(Role.ADMIN, Role.WAREHOUSE),
  [
    param('id').isInt(),
    body('quantity').isInt({ gt: 0 }).withMessage('Quantity must be a positive integer'),
    body('movementType').isIn(['IN', 'OUT']).withMessage('movementType must be IN or OUT'),
    body('reason').optional().isString(),
  ],
  validate,
  adjustStock
);

export default router;
