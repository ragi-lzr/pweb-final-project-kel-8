
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';

import {
  listProducts,
  showProduct,
  storeProduct,
  editProduct,
  removeProduct,
} from './products.controller.js';

const router = Router();

router.get('/', listProducts);
router.get('/:id', showProduct);
router.post('/', authenticate, authorize('ADMIN'), storeProduct);
router.put('/:id', authenticate, authorize('ADMIN'), editProduct);
router.delete('/:id', authenticate, authorize('ADMIN'), removeProduct);

export default router;
