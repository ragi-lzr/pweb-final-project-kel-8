// Person D — rute dashboard admin (lihat /d-dashboard). Semua khusus ADMIN.
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import * as dashboardController from './dashboard.controller.js';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/summary', dashboardController.summary);
router.get('/status-distribution', dashboardController.statusDistribution);
router.get('/top-products', dashboardController.topProducts);
router.get('/sales', dashboardController.sales);
router.get('/by-category', dashboardController.byCategory);

export default router;
