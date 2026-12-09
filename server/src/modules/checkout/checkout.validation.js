// Person B — validasi payload checkout.
// Format request: { items: [{ productId, quantity }] }
// Jika productId muncul lebih dari sekali dalam satu request, jumlahnya digabung
// agar tidak melanggar constraint @@unique([orderId, productId]) dan total kuantitas
// tetap divalidasi terhadap stok terbaru.
import { HttpError } from '../../lib/http.js';

export function validateCheckoutInput(body) {
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Data checkout tidak valid', [
      { field: 'body', message: 'Body request harus berupa objek JSON' },
    ]);
  }

  const { items } = body;

  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpError(400, 'Keranjang belanja tidak boleh kosong', [
      { field: 'items', message: 'Minimal harus ada 1 produk untuk checkout' },
    ]);
  }

  const mergedMap = new Map();

  items.forEach((rawItem, index) => {
    if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
      errors.push({ field: `items[${index}]`, message: 'Format item tidak valid' });
      return;
    }

    const productId = Number(rawItem.productId);
    const quantity = Number(rawItem.quantity);

    if (!Number.isInteger(productId) || productId < 1) {
      errors.push({
        field: `items[${index}].productId`,
        message: 'productId harus berupa bilangan bulat positif',
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      errors.push({
        field: `items[${index}].quantity`,
        message: 'quantity harus berupa bilangan bulat minimal 1',
      });
    }

    if (Number.isInteger(productId) && productId >= 1 && Number.isInteger(quantity) && quantity >= 1) {
      mergedMap.set(productId, (mergedMap.get(productId) ?? 0) + quantity);
    }
  });

  if (errors.length > 0) {
    throw new HttpError(400, 'Data checkout tidak valid', errors);
  }

  // Diurutkan berdasarkan productId ASC agar penguncian baris (row lock) di PostgreSQL
  // selalu dalam urutan yang konsisten dan mencegah deadlock antar transaksi bersamaan.
  const normalizedItems = Array.from(mergedMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([productId, quantity]) => ({ productId, quantity }));

  return { items: normalizedItems };
}

export function normalizeIdempotencyKey(rawKey) {
  if (rawKey === undefined || rawKey === null || rawKey === '') return null;
  const key = String(rawKey).trim();
  if (!key) return null;
  if (key.length > 128) {
    throw new HttpError(400, 'Idempotency-Key terlalu panjang (maksimal 128 karakter)', [
      { field: 'idempotencyKey', message: 'Maksimal 128 karakter' },
    ]);
  }
  return key;
}
