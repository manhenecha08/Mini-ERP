import { Router } from 'express';
import { body, param } from 'express-validator';
import { Role } from '@prisma/client';
import {
  createChallan,
  listChallans,
  getChallan,
  updateChallan,
  confirmChallan,
  cancelChallan,
} from './challans.controller';
import { validate } from '../../middleware/validate';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

const itemsValidation = [
  body('customerId').optional().isInt().withMessage('customerId must be an integer'),
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.productId').isInt().withMessage('Each item needs a valid productId'),
  body('items.*.quantity').isInt({ gt: 0 }).withMessage('Each item quantity must be a positive integer'),
];

router.get('/', listChallans);
router.get('/:id', param('id').isInt(), validate, getChallan);

router.post(
  '/',
  authorize(Role.ADMIN, Role.SALES),
  [body('customerId').isInt().withMessage('customerId is required'), ...itemsValidation],
  validate,
  createChallan
);

router.put(
  '/:id',
  authorize(Role.ADMIN, Role.SALES),
  [param('id').isInt(), ...itemsValidation],
  validate,
  updateChallan
);

router.post(
  '/:id/confirm',
  authorize(Role.ADMIN, Role.SALES, Role.WAREHOUSE),
  param('id').isInt(),
  validate,
  confirmChallan
);

router.post(
  '/:id/cancel',
  authorize(Role.ADMIN, Role.SALES),
  param('id').isInt(),
  validate,
  cancelChallan
);

export default router;
