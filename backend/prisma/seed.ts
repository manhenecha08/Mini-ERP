import { PrismaClient, Role, CustomerType, CustomerStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const passwordHash = await bcrypt.hash('Password@123', 10);

  const users = await Promise.all(
    [
      { name: 'Admin User', email: 'admin@erp.test', role: Role.ADMIN },
      { name: 'Sales User', email: 'sales@erp.test', role: Role.SALES },
      { name: 'Warehouse User', email: 'warehouse@erp.test', role: Role.WAREHOUSE },
      { name: 'Accounts User', email: 'accounts@erp.test', role: Role.ACCOUNTS },
    ].map((u) =>
      prisma.user.upsert({
        where: { email: u.email },
        update: {},
        create: { ...u, passwordHash },
      })
    )
  );

  console.log(
    'Seeded users (all passwords = Password@123):',
    users.map((u) => `${u.email} (${u.role})`)
  );

  const customer1 = await prisma.customer.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Rahul Traders',
      mobile: '9876543210',
      email: 'rahul.traders@example.com',
      businessName: 'Rahul Traders Pvt Ltd',
      gstNumber: '27ABCDE1234F1Z5',
      customerType: CustomerType.WHOLESALE,
      address: 'MG Road, Indore, MP',
      status: CustomerStatus.ACTIVE,
    },
  });

  const customer2 = await prisma.customer.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'Priya Distributors',
      mobile: '9123456780',
      email: 'priya.distributors@example.com',
      businessName: 'Priya Distribution Co',
      customerType: CustomerType.DISTRIBUTOR,
      address: 'Vijay Nagar, Indore, MP',
      status: CustomerStatus.LEAD,
      followUpDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  const product1 = await prisma.product.upsert({
    where: { sku: 'SKU-001' },
    update: {},
    create: {
      name: 'Steel Pipe 2 inch',
      sku: 'SKU-001',
      category: 'Pipes',
      unitPrice: 250.0,
      currentStock: 500,
      minStockAlert: 50,
      location: 'Warehouse A',
    },
  });

  const product2 = await prisma.product.upsert({
    where: { sku: 'SKU-002' },
    update: {},
    create: {
      name: 'Copper Wire 1mm',
      sku: 'SKU-002',
      category: 'Electrical',
      unitPrice: 120.5,
      currentStock: 20,
      minStockAlert: 30,
      location: 'Warehouse B',
    },
  });

  console.log('Seeded customers and products:', {
    customers: [customer1.name, customer2.name],
    products: [product1.name, product2.name],
  });

  console.log('Seeding complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
