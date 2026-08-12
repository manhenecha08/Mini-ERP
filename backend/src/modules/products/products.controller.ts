import { Request, Response } from 'express';
import prisma from '../../config/db';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';
import { Prisma, MovementType } from '@prisma/client';

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const { name, sku, category, unitPrice, currentStock, minStockAlert, location } = req.body;

  const product = await prisma.product.create({
    data: {
      name,
      sku,
      category,
      unitPrice,
      currentStock: currentStock ?? 0,
      minStockAlert: minStockAlert ?? 0,
      location,
    },
  });

  // Log the opening stock as an initial IN movement, if any.
  if (product.currentStock > 0) {
    await prisma.stockMovement.create({
      data: {
        productId: product.id,
        quantity: product.currentStock,
        movementType: MovementType.IN,
        reason: 'Opening stock',
        createdById: req.user?.id,
      },
    });
  }

  res.status(201).json({ success: true, message: 'Product created', data: product });
});

export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(parseInt(req.query.page as string) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 10, 1), 100);
  const search = (req.query.search as string) || '';
  const category = req.query.category as string | undefined;
  const lowStock = req.query.lowStock === 'true';

  const where: Prisma.ProductWhereInput = {
    AND: [
      search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { sku: { contains: search, mode: 'insensitive' } },
              { category: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {},
      category ? { category } : {},
    ],
  };

  let products = await prisma.product.findMany({
    where,
    skip: (page - 1) * limit,
    take: limit,
    orderBy: { createdAt: 'desc' },
  });

  if (lowStock) {
    products = products.filter((p) => p.currentStock <= p.minStockAlert);
  }

  const total = await prisma.product.count({ where });

  res.status(200).json({
    success: true,
    data: products,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

export const getProduct = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      stockMovements: {
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: { createdBy: { select: { name: true } } },
      },
    },
  });
  if (!product) throw new ApiError(404, 'Product not found');
  res.status(200).json({ success: true, data: product });
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Product not found');

  const { name, sku, category, unitPrice, minStockAlert, location, isActive } = req.body;

  const product = await prisma.product.update({
    where: { id },
    data: { name, sku, category, unitPrice, minStockAlert, location, isActive },
  });

  res.status(200).json({ success: true, message: 'Product updated', data: product });
});

// Dedicated endpoint for adjusting stock, always logged in stock_movements.
export const adjustStock = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { quantity, movementType, reason } = req.body;

  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw new ApiError(404, 'Product not found');

  if (movementType === MovementType.OUT && product.currentStock - quantity < 0) {
    throw new ApiError(400, `Insufficient stock. Available: ${product.currentStock}, requested: ${quantity}`);
  }

  const newStock =
    movementType === MovementType.IN ? product.currentStock + quantity : product.currentStock - quantity;

  const [updatedProduct, movement] = await prisma.$transaction([
    prisma.product.update({ where: { id }, data: { currentStock: newStock } }),
    prisma.stockMovement.create({
      data: {
        productId: id,
        quantity,
        movementType,
        reason,
        createdById: req.user?.id,
      },
    }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Stock adjusted',
    data: { product: updatedProduct, movement },
  });
});
