// Person D — navigasi berdasarkan role.
// Menyembunyikan menu hanya soal tampilan; hak akses tetap dicek di backend.
import { NavLink, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

const MENU = {
  GUEST: [
    { to: '/', label: 'Katalog' },
    { to: '/login', label: 'Masuk' },
    { to: '/register', label: 'Daftar' },
  ],
  BUYER: [
    { to: '/', label: 'Katalog' },
    { to: '/cart', label: 'Keranjang' },
    { to: '/orders', label: 'Riwayat' },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Dashboard' },
    { to: '/admin/products', label: 'Produk' },
    { to: '/admin/categories', label: 'Kategori' },
    { to: '/admin/orders', label: 'Pesanan' },
  ],
};

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();

  const links = MENU[user?.role ?? 'GUEST'];

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <span className="mr-auto font-bold text-emerald-700">Kantin Kejujuran</span>

        {/* Selama sesi diperiksa, menu belum ditampilkan agar tidak "berkedip" */}
        {!loading &&
          links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => (isActive ? 'font-semibold text-emerald-700' : 'text-slate-600 hover:text-slate-900')}
            >
              {link.label}
              {link.to === '/cart' && totalItems > 0 && (
                <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 py-0.5 text-xs font-semibold text-white">
                  {totalItems}
                </span>
              )}
            </NavLink>
          ))}

        {user && (
          <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
            <span className="text-sm text-slate-500">
              {user.name} <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{user.role}</span>
            </span>
            <button type="button" onClick={handleLogout} className="text-sm font-medium text-red-600 hover:text-red-700">
              Keluar
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
