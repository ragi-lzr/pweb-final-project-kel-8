// Person B — logika transaksi checkout, perhitungan total, dan pencegahan request ganda.
// Dipisahkan dari import PrismaClient agar seluruh alur transaksi (termasuk rollback
// dan race condition) bisa diuji secara deterministik tanpa harus terhubung ke DB.
import { HttpError } from '../../lib/http.js';
import { normalizeIdempotencyKey, validateCheckoutInput } from './checkout.validation.js';

const DEFAULT_IDEMPOTENCY_TTL_MS = 5 * 60 * 1000; // 5 menit

// Memvalidasi keberadaan produk, status aktif, serta kecukupan stok,
// lalu menghitung harga snapshot, subtotal tiap item, dan totalAmount di backend.
export function prepareCheckoutItems(items, products) {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const missingErrors = [];
  const stockErrors = [];

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product) {
      missingErrors.push({
        field: 'items',
        productId: item.productId,
        message: `Produk dengan ID ${item.productId} tidak ditemukan`,
      });
      continue;
    }

    if (!product.isActive) {
      stockErrors.push({
        field: 'items',
        productId: product.id,
        productName: product.name,
        message: `Produk "${product.name}" sedang tidak aktif dan tidak dapat dibeli`,
      });
      continue;
    }

    if (product.stock <= 0) {
      stockErrors.push({
        field: 'items',
        productId: product.id,
        productName: product.name,
        requested: item.quantity,
        available: 0,
        message: `Stok "${product.name}" sedang habis (stok: 0)`,
      });
      continue;
    }

    if (product.stock < item.quantity) {
      stockErrors.push({
        field: 'items',
        productId: product.id,
        productName: product.name,
        requested: item.quantity,
        available: product.stock,
        message: `Stok "${product.name}" tidak mencukupi (diminta: ${item.quantity}, tersedia: ${product.stock})`,
      });
    }
  }

  if (missingErrors.length > 0) {
    throw new HttpError(404, 'Sebagian produk tidak ditemukan', missingErrors);
  }

  if (stockErrors.length > 0) {
    throw new HttpError(409, 'Stok produk tidak mencukupi atau produk tidak tersedia', stockErrors);
  }

  // Harga selalu diambil dari database (snapshot saat checkout), bukan dari input client.
  const preparedItems = items.map((item) => {
    const product = productMap.get(item.productId);
    const price = product.price;
    const subtotal = price * item.quantity;
    return {
      productId: product.id,
      productName: product.name,
      quantity: item.quantity,
      price,
      subtotal,
    };
  });

  const totalAmount = preparedItems.reduce((sum, item) => sum + item.subtotal, 0);

  return { preparedItems, totalAmount };
}

function formatCheckoutResponse(order) {
  const { user: buyer, activityLogs, ...rest } = order;
  return {
    ...rest,
    buyer,
    logs: activityLogs,
  };
}

export function createCheckoutExecutor(db, { idempotencyTtlMs = DEFAULT_IDEMPOTENCY_TTL_MS } = {}) {
  // Menyimpan request yang sedang berjalan atau baru saja selesai berdasarkan (userId:key)
  // untuk mencegah pemotongan stok dua kali akibat klik ganda / retry jaringan.
  const idempotencyStore = new Map();

  function pruneExpiredKeys(now) {
    for (const [cacheKey, entry] of idempotencyStore.entries()) {
      if (entry.expiresAt && entry.expiresAt <= now) {
        idempotencyStore.delete(cacheKey);
      }
    }
  }

  async function runTransaction(items, user) {
    const productIds = items.map((item) => item.productId);

    const createdOrder = await db.$transaction(async (tx) => {
      // 1. Ambil data produk terbaru di dalam transaksi
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true, price: true, stock: true, isActive: true },
      });

      // 2. Validasi produk & stok + hitung subtotal & totalAmount di backend
      const { preparedItems, totalAmount } = prepareCheckoutItems(items, products);

      // 3. Kurangi stok secara atomik dengan syarat stock >= quantity & isActive = true.
      //    Urutan productId sudah ASC dari validasi untuk mencegah deadlock antar transaksi.
      //    Jika ada transaksi lain yang lebih dulu menghabiskan stok, count = 0 dan
      //    seluruh transaksi di-rollback otomatis oleh Prisma.
      for (const item of preparedItems) {
        const updated = await tx.product.updateMany({
          where: {
            id: item.productId,
            isActive: true,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (updated.count === 0) {
          throw new HttpError(409, `Stok "${item.productName}" tidak mencukupi atau baru saja berubah`, [
            {
              field: 'items',
              productId: item.productId,
              productName: item.productName,
              requested: item.quantity,
              message: `Stok "${item.productName}" tidak mencukupi saat diproses`,
            },
          ]);
        }
      }

      // 4. Buat order, detail order_items, dan catatan activity_logs (CHECKOUT)
      //    dalam satu transaksi yang sama.
      const order = await tx.order.create({
        data: {
          userId: user.id,
          totalAmount,
          status: 'PENDING',
          items: {
            create: preparedItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.price,
              subtotal: item.subtotal,
            })),
          },
          activityLogs: {
            create: {
              actorId: user.id,
              action: 'CHECKOUT',
              oldStatus: null,
              newStatus: 'PENDING',
            },
          },
        },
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
              productId: true,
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

      return order;
    });

    return formatCheckoutResponse(createdOrder);
  }

  async function executeCheckout(body, user, rawIdempotencyKey) {
    if (!user?.id) {
      throw new HttpError(401, 'Silakan login terlebih dahulu');
    }

    const { items } = validateCheckoutInput(body);
    const idempotencyKey = normalizeIdempotencyKey(rawIdempotencyKey);

    if (!idempotencyKey) {
      return runTransaction(items, user);
    }

    const now = Date.now();
    pruneExpiredKeys(now);

    const cacheKey = `${user.id}:${idempotencyKey}`;
    const existing = idempotencyStore.get(cacheKey);

    if (existing) {
      if (existing.status === 'completed') {
        return existing.result;
      }
      // Request identik masih berjalan bersamaan -> tunggu hasil yang sama agar stok
      // tidak pernah dikurangi dua kali.
      return existing.promise;
    }

    const promise = runTransaction(items, user)
      .then((result) => {
        idempotencyStore.set(cacheKey, {
          status: 'completed',
          result,
          expiresAt: Date.now() + idempotencyTtlMs,
        });
        return result;
      })
      .catch((err) => {
        // Jika gagal (misal stok kurang), hapus key agar buyer bisa memperbaiki
        // keranjang dan mencoba lagi.
        idempotencyStore.delete(cacheKey);
        throw err;
      });

    idempotencyStore.set(cacheKey, { status: 'in_flight', promise });
    return promise;
  }

  function clearIdempotencyCache() {
    idempotencyStore.clear();
  }

  return { executeCheckout, clearIdempotencyCache };
}
