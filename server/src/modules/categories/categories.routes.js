
// Person A — kategori. GET juga dipakai sebagai sumber dropdown di frontend.
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';

import {
  listCategories,
  storeCategory,
  editCategory,
  removeCategory,
} from './categories.controller.js';

const router = Router();

router.get('/', listCategories); // daftar kategori (publik)
router.post('/', authenticate, authorize('ADMIN'), storeCategory);
router.put('/:id', authenticate, authorize('ADMIN'), editCategory);
router.delete('/:id', authenticate, authorize('ADMIN'), removeCategory);

export default router;
