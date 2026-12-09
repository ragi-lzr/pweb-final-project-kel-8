// Person C - controller pesanan. Tipis: baca request, panggil service, kirim respons.
// Express 5 meneruskan error dari fungsi async ke errorHandler, jadi tanpa try/catch.
import * as ordersService from './orders.service.js';
import { ORDER_STATUSES } from './orders.rules.js';

// Pilihan dropdown status. Diambil dari backend supaya selalu sama dengan enum database.
export function statuses(req, res) {
  res.json(ORDER_STATUSES);
}

export async function list(req, res) {
  res.json(await ordersService.listOrders(req.query, req.user));
}

export async function detail(req, res) {
  res.json(await ordersService.getOrder(ordersService.parseId(req.params.id), req.user));
}

export async function updateStatus(req, res) {
  const id = ordersService.parseId(req.params.id);
  res.json(await ordersService.changeStatus(id, req.body?.status, req.user));
}

export async function cancel(req, res) {
  res.json(await ordersService.cancelOrder(ordersService.parseId(req.params.id), req.user));
}
