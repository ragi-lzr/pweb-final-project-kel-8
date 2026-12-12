// Person D — halaman login
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import FormField, { toFieldErrors } from '../../components/FormField.jsx';
import Window from '../../components/Window.jsx';

// Halaman awal setelah login, berdasarkan role
export function homePathFor(user) {
  return user.role === 'ADMIN' ? '/admin/dashboard' : '/';
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Sudah login → tidak perlu melihat form login lagi
  if (user) {
    return <Navigate to={homePathFor(user)} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const loggedIn = await login(email, password);
      // Kembali ke halaman yang tadinya ingin dibuka (dari ProtectedRoute), jika ada
      const from = location.state?.from?.pathname;
      navigate(from || homePathFor(loggedIn), { replace: true });
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  const fieldErrors = toFieldErrors(error?.errors);

  return (
    <section className="mx-auto max-w-md">
      <Window title="Kantin Kejujuran — Masuk">
      {/* Gelembung chat sapaan, ala aplikasi pesan lama */}
      <p className="mb-1 text-xs font-semibold text-navy/80">Kantin Kejujuran berkata:</p>
      <p className="mb-5 inline-block rounded-2xl rounded-tl-sm border border-[#bfe6a6] bg-gradient-to-b from-[#f2fde9] to-[#dbf5c8] px-4 py-2 text-sm text-navy">
        Hai! Masuk dulu untuk berbelanja atau mengelola kantin ✦
      </p>
      <h1 className="mb-4 text-3xl">Masuk</h1>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && <ErrorAlert error={{ message: error.message }} />}

        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-emerald-600 py-2 font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Memproses...' : 'Masuk'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Belum punya akun?{' '}
        <Link to="/register" className="font-medium text-emerald-700 underline">
          Daftar
        </Link>
      </p>
      </Window>
    </section>
  );
}
