// Person D — halaman registrasi buyer (akun admin hanya dibuat lewat seed)
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import FormField, { toFieldErrors } from '../../components/FormField.jsx';
import Window from '../../components/Window.jsx';
import { homePathFor } from './LoginPage.jsx';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (user) {
    return <Navigate to={homePathFor(user)} replace />;
  }

  // Satu handler untuk semua input: name input menentukan field mana yang diubah
  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await register(form.name, form.email, form.password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  const fieldErrors = toFieldErrors(error?.errors);

  return (
    <section className="mx-auto max-w-md">
      <Window title="Kantin Kejujuran — Daftar">
      {/* Gelembung chat sapaan, ala aplikasi pesan lama */}
      <p className="mb-1 text-xs font-semibold text-navy/80">Kantin Kejujuran berkata:</p>
      <p className="mb-5 inline-block rounded-2xl rounded-tl-sm border border-[#bfe6a6] bg-gradient-to-b from-[#f2fde9] to-[#dbf5c8] px-4 py-2 text-sm text-navy">
        Halo, teman baru! Buat akun pembeli untuk mencatat belanjaanmu ✦
      </p>
      <h1 className="mb-4 text-3xl">Daftar Akun</h1>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && <ErrorAlert error={{ message: error.message }} />}

        <FormField label="Nama" name="name" autoComplete="name" value={form.name} onChange={handleChange} error={fieldErrors.name} />
        <FormField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={fieldErrors.email} />
        <FormField
          label="Password (minimal 6 karakter)"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-emerald-600 py-2 font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Memproses...' : 'Daftar'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Sudah punya akun?{' '}
        <Link to="/login" className="font-medium text-emerald-700 underline">
          Masuk
        </Link>
      </p>
      </Window>
    </section>
  );
}
