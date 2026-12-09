// Person C - query & aturan pesanan.
//
// PRINSIP:
// 1. Buyer hanya pernah melihat pesanan miliknya (disaring di WHERE, bukan di frontend).
// 2. Setiap perubahan status dibungkus prisma.$transaction bersama pengembalian
//    stok dan pencatatan activity log, jadi ketiganya jadi semua atau gagal semua.
// 3. Pencegahan perubahan ganda: updateMany diberi syarat status lama. Kalau ada
//    permintaan lain yang lebih dulu mengubah status, count = 0 dan kita balas 409.
import prisma from '../../config/database.js';
import { HttpError, paginated, parsePagination } from '../../lib/http.js';
import { ACTION_BY_TARGET, ORDER_STATUSES, STATUS_ACTIONS, allowedFrom, shouldReturnStock } from './orders.rules.js';

// Kolom yang boleh dipakai untuk ?sortBy=
export const SORTABLE = ['createdAt', 'totalAmount', 'status', 'id'];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Mengubah 'YYYY-MM-DD' menjadi Date. endOfDay -> 23:59:59.999 agar ?to= inklusif.
// Perilakunya sengaja dibuat sama dengan filter dashboard Person D.
function parseDate(text, endOfDay) {
  if (!DATE_PATTERN.test(text)) return null;
  const [year, month, day] = text.split('-').map(Number);
  const date = endOfDay ? new Date(year, month - 1, day, 23, 59, 59, 999) : new Date(year, month - 1, day);
  // Menolak tanggal yang tidak ada, mis. 2026-02-31 (JS akan menggesernya ke Maret)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

// Membaca & memvalidasi ?search=&status=&from=&to=&sortBy=&order=
// Mengembalikan { filter, errors }. errors kosong = valid.
export function parseListQuery(query) {
  const errors = [];
  const filter = { search: '', status: null, from: null, to: null, sortBy: 'createdAt', order: 'desc' };

  if (query.search) filter.search = String(query.search).trim().slice(0, 100);

  if (query.status) {
    if (ORDER_STATUSES.includes(query.status)) filter.status = query.status;
    else errors.push({ field: 'status', message: `status harus salah satu dari: ${ORDER_STATUSES.join(', ')}` });
  }
  if (query.from) {
    filter.from = parseDate(query.from, false);
    if (!filter.from) errors.push({ field: 'from', message: 'Tanggal awal tidak valid (format YYYY-MM-DD)' });
  }
  if (query.to) {
    filter.to = parseDate(query.to, true);
    if (!filter.to) errors.push({ field: 'to', message: 'Tanggal akhir tidak valid (format YYYY-MM-DD)' });
  }
  if (filter.from && filter.to && filter.from > filter.to) {
    errors.push({ field: 'to', message: 'Tanggal akhir tidak boleh sebelum tanggal awal' });
  }
  if (query.sortBy) {
    if (SORTABLE.includes(query.sortBy)) filter.sortBy = query.sortBy;
    else errors.push({ field: 'sortBy', message: `sortBy harus salah satu dari: ${SORTABLE.join(', ')}` });
  }
  if (query.order) {
    if (['asc', 'desc'].includes(query.order)) filter.order = query.order;
    else errors.push({ field: 'order', message: 'order harus asc atau desc' });
  }

  return { filter, errors };
}

export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'ID pesanan tidak valid');
  return id;
}

// Kondisi WHERE daftar pesanan. Inilah satu-satunya tempat pembatasan "milik sendiri".
function buildWhere(filter, user) {
  const where = {};

  // Buyer hanya boleh melihat pesanannya sendiri; admin melihat semua.
  if (user.role !== 'ADMIN') where.userId = user.id;

  if (filter.status) where.status = filter.status;

  if (filter.from || filter.to) {
    where.createdAt = {};
    if (filter.from) where.createdAt.gte = filter.from;
    if (filter.to) where.createdAt.lte = filter.to;
  }

  // Pencarian: nomor pesanan, nama/email pembeli, atau nama produk di dalam pesanan.
  // Prisma menggabungkan where.OR dengan kondisi lain memakai AND, jadi batasan
  // userId di atas tetap berlaku saat buyer memakai pencarian.
  if (filter.search) {
    where.OR = [
      { user: { name: { contains: filter.search, mode: 'insensitive' } } },
      { user: { email: { contains: filter.search, mode: 'insensitive' } } },
      { items: { some: { product: { name: { contains: filter.search, mode: 'insensitive' } } } } },
    ];
    const id = Number(filter.search);
    if (Number.isInteger(id) && id > 0) where.OR.push({ id });
  }

  return where;
}

function toListItem(order) {
  return {
    id: order.id,
    status: order.status,
    totalAmount: order.totalAmount,
    createdAt: order.createdAt,
    buyer: order.user,
    itemCount: order.items.length,
    totalQuantity: order.items.reduce((sum, item) => sum + item.quantity, 0),
    productNames: order.items.map((item) => item.product.name),
  };
}

// GET /api/orders
export async function listOrders(query, user) {
  const { filter, errors } = parseListQuery(query);
  if (errors.length > 0) throw new HttpError(400, 'Filter pesanan tidak valid', errors);

  const pagination = parsePagination(query);
  const where = buildWhere(filter, user);

  // id dipakai sebagai pengurut kedua agar pesanan dengan nilai sama tidak
  // berpindah-pindah halaman (urutannya tidak pasti tanpa tie-breaker).
  const orderBy = filter.sortBy === 'id'
    ? [{ id: filter.order }]
    : [{ [filter.sortBy]: filter.order }, { id: 'desc' }];

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy,
      skip: pagination.skip,
      take: pagination.limit,
      select: {
        id: true,
        status: true,
        totalAmount: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
        items: { select: { quantity: true, product: { select: { id: true, name: true } } } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return paginated(orders.map(toListItem), total, pagination);
}

// GET /api/orders/:id
export async function getOrder(id, user) {
  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      totalAmount: true,
      createdAt: true,
      updatedAt: true,
      user: { select: { id: true, name: true, email: true } },
      items: {
        orderBy: { id: 'asc' },
        select: {
          id: true,
          quantity: true,
          price: true,
          subtotal: true,
          product: { select: { id: true, name: true } },
        },
      },
      activityLogs: {
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          action: true,
          oldStatus: true,
          newStatus: true,
          createdAt: true,
          actor: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });

  // Pesanan orang lain dibalas 404, bukan 403, supaya keberadaan pesanan
  // milik orang lain tidak bocor dari kode respons.
  if (!order || (user.role !== 'ADMIN' && order.user.id !== user.id)) {
    throw new HttpError(404, 'Pesanan tidak ditemukan');
  }

  const { user: buyer, activityLogs, ...rest } = order;
  return {
    ...rest,
    buyer,
    logs: activityLogs,
    // Aksi yang boleh dilakukan pemanggil saat ini. Frontend memakainya untuk
    // menampilkan tombol; backend tetap memeriksa ulang aturannya sendiri.
    allowedActions: Object.keys(STATUS_ACTIONS).filter((action) => allowedFrom(action, user.role).includes(order.status)),
  };
}

// PATCH /api/orders/:id/status  (admin: CONFIRMED / COMPLETED)
export async function changeStatus(id, targetStatus, actor) {
  const action = ACTION_BY_TARGET[targetStatus];
  if (!action) {
    throw new HttpError(400, 'Data tidak valid', [
      { field: 'status', message: `status harus ${Object.keys(ACTION_BY_TARGET).join(' atau ')}` },
    ]);
  }

  const from = allowedFrom(action, actor.role);
  if (from.length === 0) throw new HttpError(403, 'Anda tidak berhak mengubah status pesanan');

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, select: { status: true } });
    if (!order) throw new HttpError(404, 'Pesanan tidak ditemukan');
    if (!from.includes(order.status)) {
      throw new HttpError(409, `Pesanan berstatus ${order.status} tidak bisa diubah menjadi ${targetStatus}`);
    }

    // Syarat status lama di WHERE: kalau status sudah berubah sejak dibaca,
    // count = 0 dan tidak ada perubahan yang tertulis.
    const changed = await tx.order.updateMany({
      where: { id, status: order.status },
      data: { status: targetStatus },
    });
    if (changed.count === 0) throw new HttpError(409, 'Status pesanan baru saja berubah. Muat ulang halaman.');

    await tx.activityLog.create({
      data: { orderId: id, actorId: actor.id, action, oldStatus: order.status, newStatus: targetStatus },
    });
  });

  return getOrder(id, actor);
}

// POST /api/orders/:id/cancel  (buyer: pesanan sendiri; admin: pesanan mana pun)
export async function cancelOrder(id, actor) {
  const from = allowedFrom('CANCEL', actor.role);
  if (from.length === 0) throw new HttpError(403, 'Anda tidak berhak membatalkan pesanan');

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      select: { status: true, userId: true, items: { select: { productId: true, quantity: true } } },
    });

    if (!order || (actor.role !== 'ADMIN' && order.userId !== actor.id)) {
      throw new HttpError(404, 'Pesanan tidak ditemukan');
    }
    if (!from.includes(order.status)) {
      throw new HttpError(409, order.status === 'CANCELLED'
        ? 'Pesanan ini sudah dibatalkan'
        : `Pesanan berstatus ${order.status} tidak bisa dibatalkan`);
    }

    // Pembatalan ganda: dua permintaan bersamaan, hanya satu yang count = 1.
    // Yang kalah berhenti di sini, jadi stok tidak pernah dikembalikan dua kali.
    const changed = await tx.order.updateMany({
      where: { id, status: order.status },
      data: { status: 'CANCELLED' },
    });
    if (changed.count === 0) throw new HttpError(409, 'Pesanan baru saja diubah oleh permintaan lain. Muat ulang halaman.');

    // Stok dikurangi saat checkout, jadi dikembalikan saat pesanan dibatalkan.
    if (shouldReturnStock(order.status)) {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    await tx.activityLog.create({
      data: { orderId: id, actorId: actor.id, action: 'CANCEL', oldStatus: order.status, newStatus: 'CANCELLED' },
    });
  });

  return getOrder(id, actor);
}
