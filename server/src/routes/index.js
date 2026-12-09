// Daftar semua rute API. Setiap modul mendaftarkan rutenya di sini (file bersama, ubah lewat PR).
import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import dashboardRoutes from '../modules/dashboard/dashboard.routes.js';
import productRoutes from '../modules/products/products.routes.js';
import categoryRoutes from '../modules/categories/categories.routes.js';
import checkoutRoutes from '../modules/checkout/checkout.routes.js';
import orderRoutes from '../modules/orders/orders.routes.js';

const router = Router();

router.use('/auth', authRoutes); // Person D
router.use('/dashboard', dashboardRoutes); // Person D
router.use('/products', productRoutes); // Person A
router.use('/categories', categoryRoutes); // Person A
router.use('/checkout', checkoutRoutes); // Person B
router.use('/orders', orderRoutes); // Person C

export default router;
