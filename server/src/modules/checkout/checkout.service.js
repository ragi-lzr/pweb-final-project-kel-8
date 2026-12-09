// Person B — service checkout terhubung ke PrismaClient utama.
import prisma from '../../config/database.js';
import { createCheckoutExecutor } from './checkout.logic.js';

const { executeCheckout } = createCheckoutExecutor(prisma);

export async function checkout(body, user, idempotencyKey) {
  return executeCheckout(body, user, idempotencyKey);
}
