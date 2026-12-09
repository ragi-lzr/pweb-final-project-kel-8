// Person D — membatasi halaman berdasarkan login & role.
// Pemakaian di App.jsx: <Route element={<ProtectedRoute roles={['ADMIN']} />}> ... </Route>
// Catatan: ini hanya untuk tampilan. Pengamanan sebenarnya ada di middleware backend.
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingState from './LoadingState.jsx';

export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState text="Memeriksa sesi..." />;
  }

  // Belum login → ke halaman login, simpan halaman asal agar bisa kembali setelah login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Sudah login tapi role-nya tidak diizinkan → 403
  if (roles && !roles.includes(user.role)) {
    return (
      <section className="py-16 text-center">
        <h1 className="text-3xl font-bold">403</h1>
        <p className="mt-2 text-slate-500">Akses ditolak. Halaman ini bukan untuk akun Anda.</p>
        <Link to="/" className="mt-4 inline-block text-emerald-700 underline">
          Kembali ke katalog
        </Link>
      </section>
    );
  }

  return <Outlet />;
}
