// Person B — controller checkout. Tipis: baca request, panggil service, kirim respons 201.
// Express 5 otomatis meneruskan error async ke errorHandler, jadi tidak perlu try/catch.
import * as checkoutService from './checkout.service.js';

export async function create(req, res) {
  const idempotencyKey = req.get('Idempotency-Key') ?? req.body?.idempotencyKey;
  const order = await checkoutService.checkout(req.body, req.user, idempotencyKey);
  res.status(201).json(order);
}
