// Person D — query agregasi dashboard.
// PRINSIP: semua angka DIHITUNG DI DATABASE (count / aggregate / groupBy / SQL),
// bukan dari data daftar yang di-paginate. Dengan begitu rekap selalu mencakup
// SELURUH data yang memenuhi filter, termasuk yang ada di halaman lain.
import { Prisma } from '../../../generated/prisma/client.ts';
import prisma from '../../config/database.js';

// Status order yang dihitung sebagai "terjual" (omzet, item terjual, produk terlaris).
// Ubah hanya jika sudah disepakati tim (mis. CONFIRMED ikut dihitung).
export const SOLD_STATUSES = ['COMPLETED'];

export const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

// Zona waktu untuk mengelompokkan penjualan per hari/bulan (database menyimpan UTC)
const TIMEZONE = 'Asia/Jakarta';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Mengubah 'YYYY-MM-DD' menjadi Date (waktu lokal server). endOfDay → 23:59:59.999
function parseDate(text, endOfDay) {
  if (!DATE_PATTERN.test(text)) return null;
  const [year, month, day] = text.split('-').map(Number);
  const date = endOfDay ? new Date(year, month - 1, day, 23, 59, 59, 999) : new Date(year, month - 1, day);
  // Menolak tanggal yang tidak ada, mis. 2026-02-31 (JS akan menggesernya ke Maret)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

// Membaca & memvalidasi query filter: ?from=YYYY-MM-DD&to=YYYY-MM-DD&categoryId=
// Mengembalikan { filter, errors }. errors kosong = valid.
export function parseFilter(query) {
  const errors = [];
  const filter = {};

  if (query.from) {
    filter.from = parseDate(query.from, false);
    if (!filter.from) errors.push({ field: 'from', message: 'Tanggal awal tidak valid (format YYYY-MM-DD)' });
  }
  if (query.to) {
    filter.to = parseDate(query.to, true); // inklusif sampai akhir hari
    if (!filter.to) errors.push({ field: 'to', message: 'Tanggal akhir tidak valid (format YYYY-MM-DD)' });
  }
  if (filter.from && filter.to && filter.from > filter.to) {
    errors.push({ field: 'to', message: 'Tanggal akhir tidak boleh sebelum tanggal awal' });
  }
  if (query.categoryId) {
    filter.categoryId = Number(query.categoryId);
    if (!Number.isInteger(filter.categoryId) || filter.categoryId < 1) {
      errors.push({ field: 'categoryId', message: 'Kategori tidak valid' });
    }
  }

  return { filter, errors };
}

// Kondisi WHERE untuk tabel orders.
// - soldOnly: hanya order berstatus SOLD_STATUSES
// - categoryId: order yang memuat minimal satu produk dari kategori tsb.
function orderWhere(filter, { soldOnly = false } = {}) {
  const where = {};
  if (filter.from || filter.to) {
    where.createdAt = {};
    if (filter.from) where.createdAt.gte = filter.from;
    if (filter.to) where.createdAt.lte = filter.to;
  }
  if (soldOnly) where.status = { in: SOLD_STATUSES };
  if (filter.categoryId) where.items = { some: { product: { categoryId: filter.categoryId } } };
  return where;
}

// Kondisi WHERE untuk tabel order_items yang dihitung sebagai "terjual".
// Jika difilter kategori, hanya item dari kategori itu yang dijumlahkan.
function soldItemWhere(filter) {
  const where = { order: orderWhere({ from: filter.from, to: filter.to }, { soldOnly: true }) };
  if (filter.categoryId) where.product = { categoryId: filter.categoryId };
  return where;
}

// Potongan SQL WHERE yang setara dengan soldItemWhere, untuk query mentah ($queryRaw).
// Prisma.sql menyisipkan nilai sebagai parameter, jadi aman dari SQL injection.
function soldItemSql(filter) {
  const conditions = [Prisma.sql`o.status::text IN (${Prisma.join(SOLD_STATUSES)})`];
  // created_at bertipe timestamp tanpa zona waktu berisi waktu UTC, jadi tanggal filter
  // dikirim sebagai teks UTC lalu di-cast agar sama persis dengan cara Prisma menyimpannya.
  if (filter.from) conditions.push(Prisma.sql`o.created_at >= ${filter.from.toISOString()}::timestamp`);
  if (filter.to) conditions.push(Prisma.sql`o.created_at <= ${filter.to.toISOString()}::timestamp`);
  if (filter.categoryId) conditions.push(Prisma.sql`p.category_id = ${filter.categoryId}`);
  return Prisma.join(conditions, ' AND ');
}

// Ringkasan untuk kartu statistik
export async function getSummary(filter) {
  // Tiga query dijalankan bersamaan (paralel) agar lebih cepat
  const [totalOrders, sold, availableProducts] = await Promise.all([
    prisma.order.count({ where: orderWhere(filter) }),
    prisma.orderItem.aggregate({
      where: soldItemWhere(filter),
      _sum: { subtotal: true, quantity: true },
    }),
    prisma.product.count({
      where: {
        isActive: true,
        stock: { gt: 0 },
        ...(filter.categoryId && { categoryId: filter.categoryId }),
      },
    }),
  ]);

  return {
    totalOrders,
    // Omzet = jumlah subtotal item yang terjual. Tanpa filter kategori,
    // nilainya sama dengan SUM(orders.total_amount) order COMPLETED.
    revenue: sold._sum.subtotal ?? 0, // _sum bernilai null jika tidak ada data
    soldItems: sold._sum.quantity ?? 0,
    availableProducts,
  };
}

// Jumlah order per status. Keempat status selalu muncul (0 jika kosong).
export async function getStatusDistribution(filter) {
  const groups = await prisma.order.groupBy({
    by: ['status'],
    where: orderWhere(filter),
    _count: { _all: true },
  });

  return ORDER_STATUSES.map((status) => ({
    status,
    count: groups.find((group) => group.status === status)?._count._all ?? 0,
  }));
}

// Produk dengan jumlah terjual terbanyak
export async function getTopProducts(filter, limit) {
  const groups = await prisma.orderItem.groupBy({
    by: ['productId'],
    where: soldItemWhere(filter),
    _sum: { quantity: true, subtotal: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take: limit,
  });

  // groupBy hanya mengembalikan productId, jadi ambil nama & kategori dalam satu query
  const products = await prisma.product.findMany({
    where: { id: { in: groups.map((group) => group.productId) } },
    select: { id: true, name: true, category: { select: { name: true } } },
  });

  return groups.map((group) => {
    const product = products.find((p) => p.id === group.productId);
    return {
      productId: group.productId,
      name: product?.name ?? '(produk dihapus)',
      categoryName: product?.category?.name ?? '-',
      quantity: group._sum.quantity ?? 0,
      revenue: group._sum.subtotal ?? 0,
    };
  });
}

// Penjualan per hari / per bulan (untuk grafik)
export async function getSales(filter, groupBy) {
  const unit = groupBy === 'month' ? 'month' : 'day';
  const format = unit === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD';
  // created_at disimpan dalam UTC → ubah ke WIB sebelum dikelompokkan per hari
  const localTime = Prisma.sql`(o.created_at AT TIME ZONE 'UTC' AT TIME ZONE ${TIMEZONE})`;

  const rows = await prisma.$queryRaw`
    SELECT to_char(date_trunc(${unit}, ${localTime}), ${format}) AS period,
           COUNT(DISTINCT o.id)   AS orders,
           SUM(oi.subtotal)       AS revenue
    FROM order_items oi
    JOIN orders o   ON o.id = oi.order_id
    JOIN products p ON p.id = oi.product_id
    WHERE ${soldItemSql(filter)}
    GROUP BY 1
    ORDER BY 1`;

  // COUNT/SUM dari PostgreSQL datang sebagai BigInt, yang tidak bisa diubah ke JSON
  return rows.map((row) => ({
    period: row.period,
    orders: Number(row.orders),
    revenue: Number(row.revenue),
  }));
}

// Penjualan per kategori
export async function getByCategory(filter) {
  const rows = await prisma.$queryRaw`
    SELECT c.id AS "categoryId", c.name,
           SUM(oi.quantity) AS quantity,
           SUM(oi.subtotal) AS revenue
    FROM order_items oi
    JOIN orders o     ON o.id = oi.order_id
    JOIN products p   ON p.id = oi.product_id
    JOIN categories c ON c.id = p.category_id
    WHERE ${soldItemSql(filter)}
    GROUP BY c.id, c.name
    ORDER BY revenue DESC`;

  return rows.map((row) => ({
    categoryId: row.categoryId,
    name: row.name,
    quantity: Number(row.quantity),
    revenue: Number(row.revenue),
  }));
}
