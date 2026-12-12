
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { apiFetch } from '../../../services/api.js';

import PageHeader from '../../../components/PageHeader.jsx';
import LoadingState from '../../../components/LoadingState.jsx';
import ErrorAlert from '../../../components/ErrorAlert.jsx';

export default function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const isEdit = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    categoryId: '',
    name: '',
    description: '',
    price: '',
    stock: '0',
  });

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadFormData() {
      setLoading(true);
      setError(null);

      try {
        const categoryResult = await apiFetch('/categories');

        if (cancelled) return;

        setCategories(categoryResult.data || []);

        if (isEdit) {
          const productResult = await apiFetch(`/products/${id}`);

          if (cancelled) return;

          const product = productResult.data;

          setForm({
            categoryId: String(product.categoryId),
            name: product.name,
            description: product.description || '',
            price: String(product.price),
            stock: String(product.stock),
          });
        }
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadFormData();

    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError(null);
    setSaving(true);

    const payload = {
      categoryId: Number(form.categoryId),
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: Number(form.price),
      stock: Number(form.stock),
    };

    try {
      if (isEdit) {
        await apiFetch(`/products/${id}`, {
          method: 'PUT',
          body: payload,
        });
      } else {
        await apiFetch('/products', {
          method: 'POST',
          body: payload,
        });
      }

      navigate('/admin/products');
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title={isEdit ? 'Edit Produk' : 'Tambah Produk'}
      />

      <Link
        to="/admin/products"
        className="inline-block text-sm font-medium text-emerald-700 hover:underline"
      >
        ← Kembali ke Daftar Produk
      </Link>

      {loading ? (
        <LoadingState text="Memuat data formulir..." />
      ) : (
        <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-800">
              Informasi Produk
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Lengkapi informasi produk yang akan ditampilkan di kantin.
            </p>
          </div>

          <ErrorAlert error={error} />

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Nama Produk *
              </label>

              <input
                id="name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                required
                placeholder="Contoh: Roti Cokelat"
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="categoryId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Kategori *
              </label>

              <select
                id="categoryId"
                name="categoryId"
                value={form.categoryId}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-emerald-500"
              >
                <option value="">Pilih kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>

              {categories.length === 0 && (
                <p className="mt-2 text-xs text-amber-600">
                  Belum ada kategori. Tambahkan kategori terlebih dahulu.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Deskripsi
              </label>

              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={3}
                placeholder="Deskripsi singkat produk..."
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="price"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Harga (Rupiah) *
                </label>

                <input
                  id="price"
                  name="price"
                  type="number"
                  min="1"
                  step="1"
                  value={form.price}
                  onChange={handleChange}
                  required
                  placeholder="5000"
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label
                  htmlFor="stock"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Stok *
                </label>

                <input
                  id="stock"
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
              <Link
                to="/admin/products"
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </Link>

              <button
                type="submit"
                disabled={saving || categories.length === 0}
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? 'Menyimpan...'
                  : isEdit
                    ? 'Simpan Perubahan'
                    : 'Tambah Produk'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
