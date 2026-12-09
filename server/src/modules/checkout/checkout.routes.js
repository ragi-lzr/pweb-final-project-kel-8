// Person B — checkout. Body: { items: [{ productId, quantity }] }
// Wajib prisma.$transaction: validasi stok → buat order → order_items → kurangi stok → activity log.
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { notImplemented } from '../../lib/http.js';

const router = Router();

router.post('/', authenticate, authorize('BUYER'), notImplemented('Person B'));

export default router;
