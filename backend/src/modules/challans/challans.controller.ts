import { Request, Response } from 'express';
import prisma from '../../config/db';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';
import { generateChallanNumber } from '../../utils/generateChallanNumber';
import { ChallanStatus, MovementType, Prisma } from '@prisma/client';

interface ChallanItemInput {
  productId: number;
  quantity: number;
}

// Create a challan as DRAFT. Stock is NOT touched at draft stage.
export const createChallan = asyncHandler(async (req: Request, res: Response) => {
  const { customerId, items } = req.body as { customerId: number; items: ChallanItemInput[] };

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new ApiError(404, 'Customer not found');

  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) } },
  });

  if (products.length !== new Set(items.map((i) => i.productId)).size) {
    throw new ApiError(400, 'One or more products in the challan were not found');
  }

  const challanNumber = await generateChallanNumber();
  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);

  const challan = await prisma.salesChallan.create({
    data: {
      challanNumber,
      customerId,
      totalQuantity,
      status: ChallanStatus.DRAFT,
      createdById: req.user?.id,
      items: {
        create: items.map((item) => {
          const product = products.find((p) => p.id === item.productId)!;
          return {
            productId: product.id,
            productNameSnap: product.name,
            productSkuSnap: product.sku,
            unitPriceSnap: product.unitPrice,
            quantity: item.quantity,
          };
        }),
      },
    },
    include: { items: true, customer: true },
  });

  res.status(201).json({ success: true, message: 'Challan created as draft', data: challan });
});

export const listChallans = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(parseInt(req.query.page as string) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 10, 1), 100);
  const status = req.query.status as string | undefined;
  const customerId = req.query.customerId ? Number(req.query.customerId) : undefined;

  const where: Prisma.SalesChallanWhereInput = {
    AND: [status ? { status: status as any } : {}, customerId ? { customerId } : {}],
  };

  const [total, challans] = await Promise.all([
    prisma.salesChallan.count({ where }),
    prisma.salesChallan.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { customer: { select: { name: true, mobile: true } }, items: true },
    }),
  ]);

  res.status(200).json({
    success: true,
    data: challans,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

export const getChallan = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const challan = await prisma.salesChallan.findUnique({
    where: { id },
    include: { customer: true, items: { include: { product: true } }, createdBy: { select: { name: true } } },
  });
  if (!challan) throw new ApiError(404, 'Challan not found');
  res.status(200).json({ success: true, data: challan });
});

// Replace items on a DRAFT challan (cannot edit once confirmed/cancelled).
export const updateChallan = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { items } = req.body as { items: ChallanItemInput[] };

  const challan = await prisma.salesChallan.findUnique({ where: { id } });
  if (!challan) throw new ApiError(404, 'Challan not found');
  if (challan.status !== ChallanStatus.DRAFT) {
    throw new ApiError(400, `Cannot edit a challan with status ${challan.status}`);
  }

  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) } },
  });
  if (products.length !== new Set(items.map((i) => i.productId)).size) {
    throw new ApiError(400, 'One or more products in the challan were not found');
  }

  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.challanItem.deleteMany({ where: { challanId: id } });
    return tx.salesChallan.update({
      where: { id },
      data: {
        totalQuantity,
        items: {
          create: items.map((item) => {
            const product = products.find((p) => p.id === item.productId)!;
            return {
              productId: product.id,
              productNameSnap: product.name,
              productSkuSnap: product.sku,
              unitPriceSnap: product.unitPrice,
              quantity: item.quantity,
            };
          }),
        },
      },
      include: { items: true, customer: true },
    });
  });

  res.status(200).json({ success: true, message: 'Challan updated', data: updated });
});

// Confirm a challan: reduces stock transactionally. Never allows negative stock.
export const confirmChallan = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  const challan = await prisma.salesChallan.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!challan) throw new ApiError(404, 'Challan not found');
  if (challan.status !== ChallanStatus.DRAFT) {
    throw new ApiError(400, `Only DRAFT challans can be confirmed. Current status: ${challan.status}`);
  }
  if (challan.items.length === 0) {
    throw new ApiError(400, 'Cannot confirm a challan with no items');
  }

  const result = await prisma.$transaction(async (tx) => {
    for (const item of challan.items) {
      const product = await tx.product.findUnique({ where: { id: item.productId } });
      if (!product) {
        throw new ApiError(404, `Product ${item.productSkuSnap} no longer exists`);
      }
      if (product.currentStock - item.quantity < 0) {
        throw new ApiError(
          400,
          `Insufficient stock for ${product.name} (${product.sku}). Available: ${product.currentStock}, required: ${item.quantity}`
        );
      }

      await tx.product.update({
        where: { id: product.id },
        data: { currentStock: product.currentStock - item.quantity },
      });

      await tx.stockMovement.create({
        data: {
          productId: product.id,
          quantity: item.quantity,
          movementType: MovementType.OUT,
          reason: `Sales challan ${challan.challanNumber}`,
          createdById: req.user?.id,
        },
      });
    }

    return tx.salesChallan.update({
      where: { id },
      data: { status: ChallanStatus.CONFIRMED },
      include: { items: true, customer: true },
    });
  });

  res.status(200).json({ success: true, message: 'Challan confirmed and stock updated', data: result });
});

export const cancelChallan = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  const challan = await prisma.salesChallan.findUnique({ where: { id }, include: { items: true } });
  if (!challan) throw new ApiError(404, 'Challan not found');
  if (challan.status === ChallanStatus.CANCELLED) {
    throw new ApiError(400, 'Challan is already cancelled');
  }

  const wasConfirmed = challan.status === ChallanStatus.CONFIRMED;

  const result = await prisma.$transaction(async (tx) => {
    // If it was already confirmed (stock already reduced), reverse the stock.
    if (wasConfirmed) {
      for (const item of challan.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { increment: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: item.quantity,
            movementType: MovementType.IN,
            reason: `Cancellation of challan ${challan.challanNumber}`,
            createdById: req.user?.id,
          },
        });
      }
    }

    return tx.salesChallan.update({
      where: { id },
      data: { status: ChallanStatus.CANCELLED },
      include: { items: true, customer: true },
    });
  });

  res.status(200).json({
    success: true,
    message: wasConfirmed ? 'Challan cancelled and stock restored' : 'Challan cancelled',
    data: result,
  });
});
