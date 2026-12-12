
import 'dotenv/config';
import prisma from '../src/config/database.js';
import bcrypt from 'bcryptjs';

async function seedUsers() {
  const password = process.env.SEED_PASSWORD;

  if (!password) {
    throw new Error('SEED_PASSWORD belum diisi di backend/.env');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const users = [
    { name: 'Admin Kantin', email: 'admin@kantin.test', role: 'ADMIN' },
    { name: 'Budi Santoso', email: 'budi@kantin.test', role: 'BUYER' },
    { name: 'Sari Wulandari', email: 'sari@kantin.test', role: 'BUYER' },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
        passwordHash,
      },
      create: { ...user, passwordHash },
    });
  }

  console.log(`Seed users: ${users.length} akun`);
}

async function seedCatalog() {
  const categories = [
    {
      name: 'Makanan Ringan',
      description: 'Kategori makanan ringan kantin',
    },
    {
      name: 'Minuman',
      description: 'Kategori minuman kantin',
    },
    {
      name: 'Alat Tulis',
      description: 'Kategori perlengkapan alat tulis',
    },
  ];

  const categoryMap = {};

  for (const category of categories) {
    const result = await prisma.category.upsert({
      where: { name: category.name },
      update: { description: category.description },
      create: category,
    });

    categoryMap[category.name] = result.id;
  }

  const products = [
    {
      category: 'Makanan Ringan',
      name: 'Roti Cokelat',
      description: 'Roti isi cokelat',
      price: 5000,
      stock: 20,
    },
    {
      category: 'Makanan Ringan',
      name: 'Keripik Singkong',
      description: 'Keripik singkong renyah',
      price: 4000,
      stock: 15,
    },
    {
      category: 'Minuman',
      name: 'Es Teh',
      description: 'Teh manis dingin',
      price: 3000,
      stock: 25,
    },
    {
      category: 'Minuman',
      name: 'Jus Jeruk',
      description: 'Jus jeruk segar',
      price: 7000,
      stock: 10,
    },
    {
      category: 'Alat Tulis',
      name: 'Pulpen Hitam',
      description: 'Pulpen tinta hitam',
      price: 3500,
      stock: 30,
    },
    {
      category: 'Alat Tulis',
      name: 'Buku Tulis',
      description: 'Buku tulis bergaris',
      price: 5000,
      stock: 0,
    },
  ];

  for (const product of products) {
    const categoryId = categoryMap[product.category];

    const existingProduct = await prisma.product.findFirst({
      where: {
        name: product.name,
        categoryId,
      },
    });

    const productData = {
      categoryId,
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock,
      isActive: true,
    };

    if (existingProduct) {
      await prisma.product.update({
        where: { id: existingProduct.id },
        data: productData,
      });
    } else {
      await prisma.product.create({
        data: productData,
      });
    }
  }

  console.log(`Seed categories: ${categories.length} kategori`);
  console.log(`Seed products: ${products.length} produk`);
}

async function seedOrders() {
  // TODO Person B & C: implementasi seed orders.
}

async function main() {
  await seedUsers();
  await seedCatalog();
  await seedOrders();

  console.log('Seed selesai');
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
