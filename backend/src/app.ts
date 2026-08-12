import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRoutes from './modules/auth/auth.routes';
import customersRoutes from './modules/customers/customers.routes';
import productsRoutes from './modules/products/products.routes';
import challansRoutes from './modules/challans/challans.routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(',') || '*',
  })
);
app.use(express.json());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'ERP-CRM API is running', timestamp: new Date().toISOString() });
});

app.use('/auth', authRoutes);
app.use('/customers', customersRoutes);
app.use('/products', productsRoutes);
app.use('/challans', challansRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
