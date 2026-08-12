import { Router } from 'express';
import { body } from 'express-validator';
import { login, me } from './auth.controller';
import { validate } from '../../middleware/validate';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isString().isLength({ min: 1 }).withMessage('Password is required'),
  ],
  validate,
  login
);

router.get('/me', authenticate, me);

export default router;
