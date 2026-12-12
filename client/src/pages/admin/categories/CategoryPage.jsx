
import { useEffect, useState } from 'react';
import PageHeader from '../../../components/PageHeader.jsx';
import LoadingState from '../../../components/LoadingState.jsx';
import EmptyState from '../../../components/EmptyState.jsx';
import ErrorAlert from '../../../components/ErrorAlert.jsx';
import { apiFetch } from '../../../services/api.js';

export default function CategoryPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [refresh, setRefresh] = useState(0);

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      setLoading(true);
      setError(null);

      try {
        const response = await apiFetch('/categories');

        if (!cancelled) {
          setCategories(response.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, [refresh]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
    setError(null);
  }

  function handleEdit(category) {
    setEditingId(category.id);
    setName(category.name);
    setDescription(category.description || '');
    setError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError(null);

    const payload = {
      name: name.trim(),
      description: description.trim(),
    };

    try {
      if (editingId) {
        await apiFetch(`/categories/${editingId}`, {
          method: 'PUT',
          body: payload,
        });
      } else {
        await apiFetch('/categories', {
          method: 'POST',
          body: payload,
        });
      }

      resetForm();
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category) {
    const confirmed = window.confirm(
      `Yakin ingin menghapus kategori "${category.name}"?`
    );

    if (!confirmed) return;

    setError(null);

    try {
      await apiFetch(`/categories/${category.id}`, {
        method: 'DELETE',
      });

      setRefresh((value) => value + 1);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader title="Kelola Kategori" />

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">
          {editingId ? 'Edit Kategori' : 'Tambah Kategori'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="category-name"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Nama Kategori
            </label>

            <input
              id="category-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: Makanan Ringan"
              maxLength={100}
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label
              htmlFor="category-description"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Deskripsi
            </label>

            <textarea
              id="category-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Deskripsi singkat kategori (opsional)"
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? 'Menyimpan...'
                : editingId
                  ? 'Simpan Perubahan'
                  : 'Tambah Kategori'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </div>

      {error && (
        <ErrorAlert
          error={error}
          onRetry={() => setRefresh((value) => value + 1)}
        />
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800">
            Daftar Kategori
          </h2>

          <span className="text-sm text-gray-500">
            {categories.length} kategori
          </span>
        </div>

        {loading ? (
          <LoadingState text="Memuat kategori..." />
        ) : categories.length === 0 ? (
          <EmptyState text="Belum ada kategori. Silakan tambahkan kategori baru." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600">
                  <th className="px-4 py-3 font-medium">Nama Kategori</th>
                  <th className="px-4 py-3 font-medium">Deskripsi</th>
                  <th className="px-4 py-3 text-center font-medium">
                    Jumlah Produk
                  </th>
                  <th className="px-4 py-3 text-center font-medium">
                    Aksi
                  </th>
                </tr>
              </thead>

              <tbody>
                {categories.map((category) => (
                  <tr
                    key={category.id}
                    className="border-b border-gray-100 last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {category.name}
                    </td>

                    <td className="px-4 py-3 text-gray-600">
                      {category.description || '-'}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                        {category._count?.products ?? 0} produk
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(category)}
                          className="rounded-md border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(category)}
                          className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
