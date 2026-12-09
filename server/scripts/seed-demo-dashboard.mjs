// DATA DEMO SEMENTARA — Person D
// Mengisi kategori, produk, dan order contoh agar dashboard bisa diuji
// sebelum seed milik Person A/B/C selesai.
//
// Jalankan (setelah `npx prisma db seed`):  npm run seed:demo-d
//
// Aman: skrip BERHENTI jika tabel products sudah berisi data, supaya tidak
// tercampur dengan data asli Person A. Untuk mengulang dari nol, kosongkan
// tabel lewat Prisma Studio atau minta izin tim untuk `prisma migrate reset`.
import 'dotenv/config';
import prisma from '../src/config/database.js';

const CATALOG = {
  Makanan: [
    ['Roti Coklat', 5000],
    ['Nasi Bungkus', 12000],
    ['Keripik Singkong', 7000],
  ],
  Minuman: [
    ['Air Mineral 600ml', 4000],
    ['Teh Kotak', 5000],
    ['Kopi Susu Botol', 9000],
  ],
  'Alat Tulis': [
    ['Pulpen Hitam', 3000],
    ['Buku Tulis 38 Lembar', 6000],
  ],
};

// Pengacak dengan seed tetap → data demo selalu sama setiap kali dibuat
let state = 20261208;
function random() {
  state = (state * 1103515245 + 12345) % 2147483648;
  return state / 2147483648;
}
const pick = (items) => items[Math.floor(random() * items.length)];

// Urutan perubahan status untuk tiap status akhir (dipakai mengisi activity_logs)
const HISTORY = {
  PENDING: [],
  CONFIRMED: [['CONFIRM', 'PENDING', 'CONFIRMED']],
  COMPLETED: [
    ['CONFIRM', 'PENDING', 'CONFIRMED'],
    ['COMPLETE', 'CONFIRMED', 'COMPLETED'],
  ],
  CANCELLED: [['CANCEL', 'PENDING', 'CANCELLED']],
};

async function main() {
  if ((await prisma.product.count()) > 0) {
    console.log('Tabel products sudah berisi data. Data demo TIDAK dibuat.');
    return;
  }

  const admin = await prisma.user.findUnique({ where: { email: 'admin@kantin.test' } });
  const buyers = await prisma.user.findMany({ where: { role: 'BUYER', email: { in: ['budi@kantin.test', 'sari@kantin.test'] } } });
  if (!admin || buyers.length === 0) {
    throw new Error('Akun seed belum ada. Jalankan `npx prisma db seed` terlebih dahulu.');
  }

  const products = [];
  for (const [categoryName, items] of Object.entries(CATALOG)) {
    const category = await prisma.category.create({ data: { name: categoryName } });
    for (const [name, price] of items) {
      products.push(await prisma.product.create({ data: { name, price, stock: 20 + Math.floor(random() * 30), categoryId: category.id } }));
    }
  }
  // Satu produk stok habis & satu nonaktif, untuk menguji "produk tersedia"
  await prisma.product.update({ where: { id: products[2].id }, data: { stock: 0 } });
  await prisma.product.update({ where: { id: products[7].id }, data: { isActive: false } });

  const statuses = ['COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED', 'CONFIRMED', 'PENDING', 'PENDING', 'CANCELLED'];
  const ORDER_COUNT = 30;

  for (let i = 0; i < ORDER_COUNT; i += 1) {
    // Tersebar dalam 14 hari terakhir, jam 07.00–16.59
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - Math.floor(random() * 14));
    createdAt.setHours(7 + Math.floor(random() * 10), Math.floor(random() * 60), 0, 0);

    // 1–3 produk berbeda per order
    const chosen = [...products].sort(() => random() - 0.5).slice(0, 1 + Math.floor(random() * 3));
    const items = chosen.map((product) => {
      const quantity = 1 + Math.floor(random() * 3);
      return { productId: product.id, quantity, price: product.price, subtotal: product.price * quantity };
    });
    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
    const status = pick(statuses);
    const buyer = pick(buyers);

    await prisma.order.create({
      data: {
        userId: buyer.id,
        totalAmount,
        status,
        createdAt,
        items: { create: items },
        activityLogs: {
          create: [
            { actorId: buyer.id, action: 'CHECKOUT', newStatus: 'PENDING', createdAt },
            ...HISTORY[status].map(([action, oldStatus, newStatus]) => ({
              actorId: action === 'CANCEL' ? buyer.id : admin.id,
              action,
              oldStatus,
              newStatus,
              createdAt,
            })),
          ],
        },
      },
    });
  }

  console.log(`Data demo dibuat: ${Object.keys(CATALOG).length} kategori, ${products.length} produk, ${ORDER_COUNT} order.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
