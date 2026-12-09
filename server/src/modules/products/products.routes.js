// Person A — produk. Daftar wajib: ?search=&categoryId=&sortBy=&order=&page=&limit=
// Respons daftar: { data, meta } (gunakan parsePagination & paginated dari lib/http.js)
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { notImplemented } from '../../lib/http.js';

const router = Router();
const todo = notImplemented('Person A');

router.get('/', todo);                                             // katalog (publik)
router.get('/:id', todo);                                          // detail produk (publik)
router.post('/', authenticate, authorize('ADMIN'), todo);          // tambah produk
router.put('/:id', authenticate, authorize('ADMIN'), todo);        // ubah produk (harga, stok, dll.)
router.delete('/:id', authenticate, authorize('ADMIN'), todo);     // hapus / nonaktifkan produk

export default router;
