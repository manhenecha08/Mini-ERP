import { Router } from 'express';
import { body, param } from 'express-validator';
import { Role } from '@prisma/client';
import {
  createCustomer,
  listCustomers,
  getCustomer,
  updateCustomer,
  deleteCustomer,
  addFollowUpNote,
} from './customers.controller';
import { validate } from '../../middleware/validate';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

const customerValidation = [
  body('name').isString().trim().notEmpty().withMessage('Customer name is required'),
  body('mobile').isString().trim().isLength({ min: 7, max: 15 }).withMessage('Valid mobile number is required'),
  body('email').optional({ nullable: true }).isEmail().withMessage('Email must be valid'),
  body('customerType')
    .optional()
    .isIn(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR'])
    .withMessage('Invalid customer type'),
  body('status').optional().isIn(['LEAD', 'ACTIVE', 'INACTIVE']).withMessage('Invalid status'),
  body('followUpDate').optional({ nullable: true }).isISO8601().withMessage('followUpDate must be a valid date'),
];

router.get('/', listCustomers);
router.get('/:id', param('id').isInt(), validate, getCustomer);

router.post(
  '/',
  authorize(Role.ADMIN, Role.SALES),
  customerValidation,
  validate,
  createCustomer
);

router.put(
  '/:id',
  authorize(Role.ADMIN, Role.SALES),
  [param('id').isInt(), ...customerValidation],
  validate,
  updateCustomer
);

router.delete('/:id', authorize(Role.ADMIN), param('id').isInt(), validate, deleteCustomer);

router.post(
  '/:id/follow-up',
  authorize(Role.ADMIN, Role.SALES),
  [param('id').isInt(), body('note').isString().trim().notEmpty().withMessage('Note text is required')],
  validate,
  addFollowUpNote
);

export default router;
