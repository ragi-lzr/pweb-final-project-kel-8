// Person B — checkout. Body: { items: [{ productId, quantity }] }
// Wajib prisma.$transaction: validasi stok -> kurangi stok atomik -> buat order -> order_items -> activity log.
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import * as checkoutController from './checkout.controller.js';

const router = Router();

router.post('/', authenticate, authorize('BUYER'), checkoutController.create);

export default router;
