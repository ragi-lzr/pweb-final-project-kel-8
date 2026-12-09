import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <section className="py-16 text-center">
      <h1 className="text-3xl font-bold">404</h1>
      <p className="mt-2 text-slate-500">Halaman tidak ditemukan.</p>
      <Link to="/" className="mt-4 inline-block text-emerald-700 underline">Kembali ke katalog</Link>
    </section>
  );
}
