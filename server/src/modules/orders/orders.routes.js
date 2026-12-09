// Person C — pesanan & riwayat. Daftar wajib: ?search=&status=&from=&to=&sortBy=&order=&page=&limit=
// Admin melihat semua order; buyer hanya order miliknya (filter req.user.id di service).
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { notImplemented } from '../../lib/http.js';

const router = Router();
const todo = notImplemented('Person C');

router.get('/statuses', todo);                                         // pilihan dropdown status
router.get('/', authenticate, todo);                                   // daftar pesanan / riwayat
router.get('/:id', authenticate, todo);                                // detail pesanan + items + log
router.patch('/:id/status', authenticate, authorize('ADMIN'), todo);   // CONFIRMED / COMPLETED
router.post('/:id/cancel', authenticate, todo);                        // batalkan (stok kembali, $transaction)

export default router;
