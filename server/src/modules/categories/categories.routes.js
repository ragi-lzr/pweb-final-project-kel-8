// Person A — kategori. GET juga dipakai sebagai sumber dropdown di frontend.
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { notImplemented } from '../../lib/http.js';

const router = Router();
const todo = notImplemented('Person A');

router.get('/', todo);                                             // daftar kategori (publik)
router.post('/', authenticate, authorize('ADMIN'), todo);
router.put('/:id', authenticate, authorize('ADMIN'), todo);
router.delete('/:id', authenticate, authorize('ADMIN'), todo);

export default router;
