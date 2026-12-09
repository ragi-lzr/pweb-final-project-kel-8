// Data awal (seed). Jalankan: npx prisma db seed
// Gunakan upsert agar seed aman dijalankan berulang kali.
import 'dotenv/config';
import prisma from '../src/config/database.js';
import bcrypt from 'bcryptjs';

// Person D — 1 admin (satu-satunya pengelola kantin) & 2 buyer untuk demo.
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
    // upsert: buat jika belum ada; jika sudah ada, samakan nama, role, dan password
    await prisma.user.upsert({
      where: { email: user.email },
      update: { name: user.name, role: user.role, passwordHash },
      create: { ...user, passwordHash },
    });
  }
  console.log(`Seed users: ${users.length} akun`);
}

async function seedCatalog() {
  // TODO Person A: buat kategori (mis. Makanan, Minuman, Alat Tulis) & beberapa produk
  // - sertakan minimal satu produk dengan stok 0 untuk menguji "stok habis"
}

async function seedOrders() {
  // TODO Person B & C: buat beberapa order contoh dengan status berbeda
  // (PENDING, CONFIRMED, COMPLETED, CANCELLED) beserta order_items & activity_logs,
  // agar dashboard dan daftar pesanan punya data untuk demo.
}

async function main() {
  await seedUsers();
  await seedCatalog();
  await seedOrders();
  console.log('Seed selesai');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
