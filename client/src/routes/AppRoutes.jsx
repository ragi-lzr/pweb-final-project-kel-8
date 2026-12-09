// Daftar semua halaman. Tambah route baru di sini lewat PR (file bersama).
import { Route, Routes } from 'react-router';
import Layout from '../components/Layout.jsx';
import ProtectedRoute from '../components/ProtectedRoute.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';
// Person D
import LoginPage from '../pages/auth/LoginPage.jsx';
import RegisterPage from '../pages/auth/RegisterPage.jsx';
import DashboardPage from '../pages/admin/DashboardPage.jsx';
// Person A
import CatalogPage from '../pages/catalog/CatalogPage.jsx';
import ProductDetailPage from '../pages/catalog/ProductDetailPage.jsx';
import ProductListPage from '../pages/admin/products/ProductListPage.jsx';
import ProductFormPage from '../pages/admin/products/ProductFormPage.jsx';
import CategoryPage from '../pages/admin/categories/CategoryPage.jsx';
// Person B
import CartPage from '../pages/cart/CartPage.jsx';
// Person C
import OrderHistoryPage from '../pages/orders/OrderHistoryPage.jsx';
import OrderDetailPage from '../pages/orders/OrderDetailPage.jsx';
import AdminOrderListPage from '../pages/admin/orders/AdminOrderListPage.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Publik */}
        <Route path="/" element={<CatalogPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Buyer */}
        <Route element={<ProtectedRoute roles={['BUYER']} />}>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrderHistoryPage />} />
        </Route>

        {/* Buyer (miliknya) & admin */}
        <Route element={<ProtectedRoute />}>
          <Route path="/orders/:id" element={<OrderDetailPage />} />
        </Route>

        {/* Admin */}
        <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']} />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="products" element={<ProductListPage />} />
          <Route path="products/new" element={<ProductFormPage />} />
          <Route path="products/:id/edit" element={<ProductFormPage />} />
          <Route path="categories" element={<CategoryPage />} />
          <Route path="orders" element={<AdminOrderListPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
