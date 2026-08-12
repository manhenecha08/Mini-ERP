import { Request, Response } from 'express';
import prisma from '../../config/db';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';
import { Prisma } from '@prisma/client';

export const createCustomer = asyncHandler(async (req: Request, res: Response) => {
  const {
    name,
    mobile,
    email,
    businessName,
    gstNumber,
    customerType,
    address,
    status,
    followUpDate,
    notes,
  } = req.body;

  const customer = await prisma.customer.create({
    data: {
      name,
      mobile,
      email,
      businessName,
      gstNumber,
      customerType,
      address,
      status,
      followUpDate: followUpDate ? new Date(followUpDate) : null,
      notes,
    },
  });

  res.status(201).json({ success: true, message: 'Customer created', data: customer });
});

export const listCustomers = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(parseInt(req.query.page as string) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 10, 1), 100);
  const search = (req.query.search as string) || '';
  const status = req.query.status as string | undefined;
  const customerType = req.query.customerType as string | undefined;

  const where: Prisma.CustomerWhereInput = {
    AND: [
      search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { mobile: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { businessName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {},
      status ? { status: status as any } : {},
      customerType ? { customerType: customerType as any } : {},
    ],
  };

  const [total, customers] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  res.status(200).json({
    success: true,
    data: customers,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

export const getCustomer = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      followUpNotes: { orderBy: { createdAt: 'desc' }, include: { createdBy: { select: { name: true } } } },
      challans: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  });
  if (!customer) throw new ApiError(404, 'Customer not found');
  res.status(200).json({ success: true, data: customer });
});

export const updateCustomer = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const existing = await prisma.customer.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Customer not found');

  const {
    name,
    mobile,
    email,
    businessName,
    gstNumber,
    customerType,
    address,
    status,
    followUpDate,
    notes,
  } = req.body;

  const customer = await prisma.customer.update({
    where: { id },
    data: {
      name,
      mobile,
      email,
      businessName,
      gstNumber,
      customerType,
      address,
      status,
      followUpDate: followUpDate ? new Date(followUpDate) : undefined,
      notes,
    },
  });

  res.status(200).json({ success: true, message: 'Customer updated', data: customer });
});

export const deleteCustomer = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const existing = await prisma.customer.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Customer not found');

  await prisma.customer.delete({ where: { id } });
  res.status(200).json({ success: true, message: 'Customer deleted' });
});

export const addFollowUpNote = asyncHandler(async (req: Request, res: Response) => {
  const customerId = Number(req.params.id);
  const { note } = req.body;

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new ApiError(404, 'Customer not found');

  const followUpNote = await prisma.followUpNote.create({
    data: {
      customerId,
      note,
      createdById: req.user?.id,
    },
  });

  res.status(201).json({ success: true, message: 'Follow-up note added', data: followUpNote });
});
