// Uji modul Cart & Checkout Person B.
// Tidak butuh database maupun server untuk skenario inti & simulasi transaksi,
// sehingga bisa dijalankan kapan saja: npm run test:b
import assert from 'node:assert/strict';
import { createCheckoutExecutor } from '../src/modules/checkout/checkout.logic.js';
import { validateCheckoutInput } from '../src/modules/checkout/checkout.validation.js';

// Simulator database transaksional (mendukung commit, rollback penuh, dan atomic updateMany)
// untuk menguji perilaku prisma.$transaction secara deterministik.
function createMockDb(initialProducts, { failOnProductUpdateId = null, failOnOrderCreate = false } = {}) {
  const state = {
    products: new Map(initialProducts.map((p) => [p.id, { ...p }])),
    orders: [],
    orderItems: [],
    activityLogs: [],
    nextOrderId: 1,
    nextOrderItemId: 1,
    nextLogId: 1,
  };

  const buyers = new Map([
    [10, { id: 10, name: 'Budi Santoso', email: 'budi@kantin.test', role: 'BUYER' }],
    [11, { id: 11, name: 'Sari Wulandari', email: 'sari@kantin.test', role: 'BUYER' }],
  ]);

  let txQueue = Promise.resolve();

  function cloneProducts(map) {
    return new Map(Array.from(map.entries()).map(([id, p]) => [id, { ...p }]));
  }

  async function $transaction(fn) {
    // Antrekan eksekusi transaksi untuk mensimulasikan isolasi & row locking database
    const run = async () => {
      const snapshotProducts = cloneProducts(state.products);
      const snapshotOrdersLen = state.orders.length;
      const snapshotOrderItemsLen = state.orderItems.length;
      const snapshotLogsLen = state.activityLogs.length;
      const snapshotNextOrderId = state.nextOrderId;
      const snapshotNextItemId = state.nextOrderItemId;
      const snapshotNextLogId = state.nextLogId;

      const tx = {
        product: {
          async findMany({ where }) {
            const ids = where?.id?.in ?? [];
            return ids
              .map((id) => state.products.get(id))
              .filter(Boolean)
              .map((p) => ({ ...p }));
          },
          async updateMany({ where, data }) {
            if (failOnProductUpdateId !== null && where.id === failOnProductUpdateId) {
              return { count: 0 };
            }
            const product = state.products.get(where.id);
            if (!product) return { count: 0 };
            if (where.isActive !== undefined && product.isActive !== where.isActive) return { count: 0 };
            if (where.stock?.gte !== undefined && product.stock < where.stock.gte) return { count: 0 };

            if (data?.stock?.decrement !== undefined) {
              product.stock -= data.stock.decrement;
            }
            return { count: 1 };
          },
        },
        order: {
          async create({ data }) {
            if (failOnOrderCreate) {
              throw new Error('Simulasi error database saat membuat order');
            }
            const now = new Date();
            const orderId = state.nextOrderId++;
            const buyer = buyers.get(data.userId) ?? { id: data.userId, name: 'Buyer', email: 'buyer@test', role: 'BUYER' };

            const createdItems = data.items.create.map((item) => {
              const product = state.products.get(item.productId);
              const record = {
                id: state.nextOrderItemId++,
                orderId,
                productId: item.productId,
                quantity: item.quantity,
                price: item.price,
                subtotal: item.subtotal,
                product: { id: product.id, name: product.name },
              };
              state.orderItems.push(record);
              return record;
            });

            const logInput = data.activityLogs.create;
            const createdLog = {
              id: state.nextLogId++,
              orderId,
              actorId: logInput.actorId,
              action: logInput.action,
              oldStatus: logInput.oldStatus,
              newStatus: logInput.newStatus,
              createdAt: now,
              actor: { id: buyer.id, name: buyer.name, role: buyer.role },
            };
            state.activityLogs.push(createdLog);

            const orderRecord = {
              id: orderId,
              userId: data.userId,
              totalAmount: data.totalAmount,
              status: data.status,
              createdAt: now,
              updatedAt: now,
              user: { id: buyer.id, name: buyer.name, email: buyer.email },
              items: createdItems,
              activityLogs: [createdLog],
            };
            state.orders.push(orderRecord);
            return orderRecord;
          },
        },
      };

      try {
        return await fn(tx);
      } catch (err) {
        // ROLLBACK: kembalikan seluruh state ke snapshot sebelum transaksi dimulai
        state.products = snapshotProducts;
        state.orders.length = snapshotOrdersLen;
        state.orderItems.length = snapshotOrderItemsLen;
        state.activityLogs.length = snapshotLogsLen;
        state.nextOrderId = snapshotNextOrderId;
        state.nextOrderItemId = snapshotNextItemId;
        state.nextLogId = snapshotNextLogId;
        throw err;
      }
    };

    const resultPromise = txQueue.then(run, run);
    txQueue = resultPromise.catch(() => {});
    return resultPromise;
  }

  return { db: { $transaction }, state };
}

const BUYER_A = { id: 10, role: 'BUYER' };
const BUYER_B = { id: 11, role: 'BUYER' };

let passed = 0;
async function uji(nama, fn) {
  await fn();
  passed += 1;
  console.log(`  OK  ${nama}`);
}

console.log('Pengujian Modul Cart & Checkout (Person B)');

await uji('validasi menolak keranjang kosong, productId/quantity tidak valid, dan menggabungkan duplikat', () => {
  assert.throws(() => validateCheckoutInput({ items: [] }), (err) => err.status === 400);
  assert.throws(() => validateCheckoutInput({ items: [{ productId: 0, quantity: 1 }] }), (err) => err.status === 400);
  assert.throws(() => validateCheckoutInput({ items: [{ productId: 1, quantity: -2 }] }), (err) => err.status === 400);

  const normalized = validateCheckoutInput({
    items: [
      { productId: 5, quantity: 1 },
      { productId: 2, quantity: 2 },
      { productId: 5, quantity: 3 },
    ],
  });
  assert.deepEqual(normalized.items, [
    { productId: 2, quantity: 2 },
    { productId: 5, quantity: 4 },
  ]);
});

await uji('checkout dengan stok mencukupi: order PENDING, stok berkurang, activity_logs CHECKOUT tercatat', async () => {
  const { db, state } = createMockDb([
    { id: 1, name: 'Air Mineral', price: 4000, stock: 20, isActive: true },
  ]);
  const { executeCheckout } = createCheckoutExecutor(db);

  const order = await executeCheckout({ items: [{ productId: 1, quantity: 3 }] }, BUYER_A);

  assert.equal(order.status, 'PENDING');
  assert.equal(order.totalAmount, 12000);
  assert.equal(order.items.length, 1);
  assert.equal(order.items[0].price, 4000);
  assert.equal(order.items[0].subtotal, 12000);
  assert.equal(state.products.get(1).stock, 17);
  assert.equal(state.activityLogs.length, 1);
  assert.equal(state.activityLogs[0].action, 'CHECKOUT');
  assert.equal(state.activityLogs[0].oldStatus, null);
  assert.equal(state.activityLogs[0].newStatus, 'PENDING');
  assert.equal(state.activityLogs[0].actorId, BUYER_A.id);
});

await uji('checkout dengan stok tidak mencukupi dan stok 0 ditolak 409 tanpa mengubah stok', async () => {
  const { db, state } = createMockDb([
    { id: 1, name: 'Air Mineral', price: 4000, stock: 2, isActive: true },
    { id: 2, name: 'Roti Coklat', price: 6000, stock: 0, isActive: true },
  ]);
  const { executeCheckout } = createCheckoutExecutor(db);

  await assert.rejects(
    () => executeCheckout({ items: [{ productId: 1, quantity: 5 }] }, BUYER_A),
    (err) => err.status === 409 && err.errors[0].available === 2,
  );
  await assert.rejects(
    () => executeCheckout({ items: [{ productId: 2, quantity: 1 }] }, BUYER_A),
    (err) => err.status === 409 && err.errors[0].available === 0,
  );

  assert.equal(state.products.get(1).stock, 2);
  assert.equal(state.products.get(2).stock, 0);
  assert.equal(state.orders.length, 0);
});

await uji('checkout produk tidak aktif ditolak 409 dan produk tidak ada ditolak 404', async () => {
  const { db, state } = createMockDb([
    { id: 1, name: 'Snack Lama', price: 5000, stock: 10, isActive: false },
  ]);
  const { executeCheckout } = createCheckoutExecutor(db);

  await assert.rejects(
    () => executeCheckout({ items: [{ productId: 1, quantity: 1 }] }, BUYER_A),
    (err) => err.status === 409,
  );
  await assert.rejects(
    () => executeCheckout({ items: [{ productId: 999, quantity: 1 }] }, BUYER_A),
    (err) => err.status === 404,
  );
  assert.equal(state.orders.length, 0);
});

await uji('pembelian beberapa produk sekaligus dan perhitungan total harga murni di backend', async () => {
  const { db, state } = createMockDb([
    { id: 1, name: 'Air Mineral', price: 4000, stock: 20, isActive: true },
    { id: 2, name: 'Roti Coklat', price: 6500, stock: 10, isActive: true },
    { id: 3, name: 'Teh Botol', price: 5500, stock: 15, isActive: true },
  ]);
  const { executeCheckout } = createCheckoutExecutor(db);

  // Simulasi client mencoba memanipulasi price & totalAmount — harus diabaikan backend
  const order = await executeCheckout(
    {
      totalAmount: 1,
      items: [
        { productId: 1, quantity: 2, price: 1 },
        { productId: 2, quantity: 3, price: 1 },
        { productId: 3, quantity: 1, price: 1 },
      ],
    },
    BUYER_A,
  );

  const expectedTotal = 2 * 4000 + 3 * 6500 + 1 * 5500; // 8000 + 19500 + 5500 = 33000
  assert.equal(order.totalAmount, expectedTotal);
  assert.equal(order.items.length, 3);
  assert.equal(state.products.get(1).stock, 18);
  assert.equal(state.products.get(2).stock, 7);
  assert.equal(state.products.get(3).stock, 14);
});

await uji('rollback penuh ketika salah satu item gagal saat validasi stok', async () => {
  const { db, state } = createMockDb([
    { id: 1, name: 'Air Mineral', price: 4000, stock: 10, isActive: true },
    { id: 2, name: 'Roti Coklat', price: 6000, stock: 1, isActive: true },
  ]);
  const { executeCheckout } = createCheckoutExecutor(db);

  await assert.rejects(
    () =>
      executeCheckout(
        {
          items: [
            { productId: 1, quantity: 2 }, // stok cukup
            { productId: 2, quantity: 5 }, // stok kurang
          ],
        },
        BUYER_A,
      ),
    (err) => err.status === 409,
  );

  assert.equal(state.products.get(1).stock, 10, 'stok item 1 harus tetap utuh');
  assert.equal(state.products.get(2).stock, 1, 'stok item 2 harus tetap utuh');
  assert.equal(state.orders.length, 0);
  assert.equal(state.orderItems.length, 0);
  assert.equal(state.activityLogs.length, 0);
});

await uji('rollback penuh ketika item kedua gagal di tengah update stok (atomic transaction)', async () => {
  const { db, state } = createMockDb(
    [
      { id: 1, name: 'Air Mineral', price: 4000, stock: 10, isActive: true },
      { id: 2, name: 'Roti Coklat', price: 6000, stock: 10, isActive: true },
    ],
    { failOnProductUpdateId: 2 },
  );
  const { executeCheckout } = createCheckoutExecutor(db);

  await assert.rejects(
    () =>
      executeCheckout(
        {
          items: [
            { productId: 1, quantity: 3 },
            { productId: 2, quantity: 2 },
          ],
        },
        BUYER_A,
      ),
    (err) => err.status === 409,
  );

  // Item 1 sempat dikurangi di dalam tx sebelum item 2 gagal -> wajib kembali ke 10
  assert.equal(state.products.get(1).stock, 10, 'stok item 1 wajib di-rollback');
  assert.equal(state.products.get(2).stock, 10);
  assert.equal(state.orders.length, 0);
  assert.equal(state.activityLogs.length, 0);
});

await uji('rollback penuh ketika pembuatan order gagal setelah stok sempat dikurangi', async () => {
  const { db, state } = createMockDb(
    [{ id: 1, name: 'Air Mineral', price: 4000, stock: 10, isActive: true }],
    { failOnOrderCreate: true },
  );
  const { executeCheckout } = createCheckoutExecutor(db);

  await assert.rejects(() => executeCheckout({ items: [{ productId: 1, quantity: 4 }] }, BUYER_A));

  assert.equal(state.products.get(1).stock, 10, 'stok wajib kembali jika order.create gagal');
  assert.equal(state.orders.length, 0);
});

await uji('request ganda dengan Idempotency-Key sama tidak mengurangi stok dua kali', async () => {
  const { db, state } = createMockDb([
    { id: 1, name: 'Air Mineral', price: 4000, stock: 20, isActive: true },
  ]);
  const { executeCheckout } = createCheckoutExecutor(db);

  const key = 'idem-test-double-click-001';
  const payload = { items: [{ productId: 1, quantity: 3 }] };

  // Simulasi 2 request bersamaan (double click) + 1 retry setelahnya
  const [res1, res2] = await Promise.all([
    executeCheckout(payload, BUYER_A, key),
    executeCheckout(payload, BUYER_A, key),
  ]);
  const res3 = await executeCheckout(payload, BUYER_A, key);

  assert.equal(res1.id, res2.id);
  assert.equal(res1.id, res3.id);
  assert.equal(state.orders.length, 1, 'hanya boleh ada 1 order yang dibuat');
  assert.equal(state.products.get(1).stock, 17, 'stok hanya berkurang sekali (20 - 3 = 17)');
});

await uji('request bersamaan tanpa Idempotency-Key saat stok terbatas tidak pernah membuat stok negatif', async () => {
  const { db, state } = createMockDb([
    { id: 1, name: 'Roti Coklat', price: 6000, stock: 5, isActive: true },
  ]);
  const { executeCheckout } = createCheckoutExecutor(db);

  const results = await Promise.allSettled([
    executeCheckout({ items: [{ productId: 1, quantity: 4 }] }, BUYER_A),
    executeCheckout({ items: [{ productId: 1, quantity: 4 }] }, BUYER_B),
  ]);

  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');

  assert.equal(fulfilled.length, 1, 'hanya 1 transaksi yang boleh berhasil');
  assert.equal(rejected.length, 1, 'transaksi kedua harus ditolak');
  assert.equal(rejected[0].reason.status, 409);
  assert.equal(state.products.get(1).stock, 1, 'stok tersisa 1 dan tidak boleh negatif');
  assert.equal(state.orders.length, 1);
});

console.log(`\n${passed} pemeriksaan lulus.`);
