// Person C - pesanan & riwayat. Daftar wajib: ?search=&status=&from=&to=&sortBy=&order=&page=&limit=
// Admin melihat semua order; buyer hanya order miliknya (filter req.user.id di service).
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import * as ordersController from './orders.controller.js';

const router = Router();

router.get('/statuses', ordersController.statuses);                                  // pilihan dropdown status
router.get('/', authenticate, ordersController.list);                                // daftar pesanan / riwayat
router.get('/:id', authenticate, ordersController.detail);                           // detail pesanan + items + log
router.patch('/:id/status', authenticate, authorize('ADMIN'), ordersController.updateStatus); // CONFIRMED / COMPLETED
router.post('/:id/cancel', authenticate, ordersController.cancel);                   // batalkan (stok kembali, $transaction)

export default router;
