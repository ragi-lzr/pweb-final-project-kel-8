// Person D — navigasi berdasarkan role.
// Menyembunyikan menu hanya soal tampilan; hak akses tetap dicek di backend.
import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { Orb } from './Window.jsx';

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

// Menu aktif tampil seperti tombol aqua yang mengilap
function linkClass({ isActive }) {
  const base = 'rounded-full px-3.5 py-1 text-sm font-semibold transition';
  return isActive
    ? `${base} gloss bg-emerald-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_2px_6px_rgb(31_134_224/0.35)]`
    : `${base} text-navy/75 hover:bg-white/80 hover:text-navy`;
}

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
    <header className="gloss sticky top-0 z-20 border-b border-frame bg-[#e6f1fd]/95 backdrop-blur shadow-[0_4px_16px_rgb(70_110_200/0.12)]">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-1.5 gap-y-2 px-4 py-2.5">
        <Link to="/" className="mr-auto flex items-center gap-2">
          <Orb className="h-7 w-7" />
          <span className="bg-gradient-to-b from-[#8fd4ff] via-[#1f86e0] to-[#0e4f9a] bg-clip-text font-display text-xl text-transparent">
            Kantin Kejujuran
          </span>
        </Link>

        {/* Selama sesi diperiksa, menu belum ditampilkan agar tidak "berkedip" */}
        {!loading &&
          links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className={linkClass}>
              {link.label}
              {link.to === '/cart' && totalItems > 0 && (
                <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-hotpink px-1.5 text-xs font-bold text-white">
                  {totalItems}
                </span>
              )}
            </NavLink>
          ))}

        {user && (
          <div className="ml-2 flex items-center gap-2">
            {/* Kartu status ala aplikasi chat lama: titik hijau = sedang online */}
            <span className="flex items-center gap-2 rounded-full border border-frame bg-white/80 py-1 pl-2 pr-3 text-xs">
              <span className="h-2.5 w-2.5 rounded-full bg-grass shadow-[0_0_4px_#8fd94f]" />
              <span className="font-semibold text-navy">{user.name}</span>
              <span className="rounded-full bg-lilac/30 px-1.5 text-[10px] font-bold text-blue-800">{user.role}</span>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="gloss rounded-full border border-hotpink/40 bg-hotpink px-3 py-1 text-sm font-semibold text-white shadow-[0_2px_6px_rgb(255_61_154/0.35)] hover:bg-magenta"
            >
              ✕ Keluar
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
