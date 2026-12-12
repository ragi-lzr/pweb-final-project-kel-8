
import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { apiFetch, formatRupiah } from '../../../services/api.js';

import PageHeader from '../../../components/PageHeader.jsx';
import LoadingState from '../../../components/LoadingState.jsx';
import EmptyState from '../../../components/EmptyState.jsx';
import ErrorAlert from '../../../components/ErrorAlert.jsx';
import Pagination from '../../../components/Pagination.jsx';

const LIMIT = 10;

export default function ProductListPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');

  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [refresh, setRefresh] = useState(0);

  // Mengambil kategori untuk filter.
  useEffect(() => {
    async function loadCategories() {
      try {
        const result = await apiFetch('/categories');
        setCategories(result.data || []);
      } catch (err) {
        console.error('Gagal mengambil kategori:', err);
      }
    }

    loadCategories();
  }, []);

  // Mengambil daftar produk.
  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(LIMIT),
          sortBy,
          order,
        });

        if (search.trim()) {
          params.set('search', search.trim());
        }

        if (categoryId) {
          params.set('categoryId', categoryId);
        }

        const result = await apiFetch(`/products?${params.toString()}`);

        if (cancelled) return;

        setProducts(result.data || []);
        setMeta(result.meta || null);
      } catch (err) {
        if (!cancelled) {
          setError(err);
          setProducts([]);
          setMeta(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [search, categoryId, sortBy, order, page, refresh]);

  function handleSort(value) {
    const [field, direction] = value.split('-');
    setSortBy(field);
    setOrder(direction);
    setPage(1);
  }

  async function handleDeactivate(product) {
    const confirmed = window.confirm(
      `Nonaktifkan produk "${product.name}"? Produk tidak akan tampil lagi di katalog buyer.`
    );

    if (!confirmed) return;

    setActionError(null);

    try {
      await apiFetch(`/products/${product.id}`, {
        method: 'DELETE',
      });

      setRefresh((value) => value + 1);
    } catch (err) {
      setActionError(err);
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader title="Kelola Produk">
        <Link
          to="/admin/products/new"
          className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          + Tambah Produk
        </Link>
      </PageHeader>

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">
            Daftar Produk
          </h2>
          <p className="text-sm text-slate-500">
            Kelola informasi, harga, kategori, dan persediaan produk kantin.
          </p>
        </div>

        {/* Search dan filter */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama produk..."
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
          />

          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm"
          >
            <option value="">Semua Kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            value={`${sortBy}-${order}`}
            onChange={(e) => handleSort(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm"
          >
            <option value="createdAt-desc">Terbaru</option>
            <option value="name-asc">Nama A-Z</option>
            <option value="name-desc">Nama Z-A</option>
            <option value="price-asc">Harga Terendah</option>
            <option value="price-desc">Harga Tertinggi</option>
            <option value="stock-asc">Stok Terendah</option>
            <option value="stock-desc">Stok Tertinggi</option>
          </select>
        </div>
      </div>

      <ErrorAlert error={actionError} />

      {loading && <LoadingState text="Memuat daftar produk..." />}

      {!loading && (
        <ErrorAlert
          error={error}
          onRetry={() => setRefresh((value) => value + 1)}
        />
      )}

      {!loading && !error && (
        <>
          {products.length === 0 ? (
            <EmptyState text="Belum ada produk yang sesuai dengan pencarian." />
          ) : (
            <>
              <p className="text-sm text-slate-500">
                Menampilkan {products.length} dari {meta?.total ?? 0} produk
              </p>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Produk</th>
                      <th className="px-4 py-3 font-semibold">Kategori</th>
                      <th className="px-4 py-3 font-semibold">Harga</th>
                      <th className="px-4 py-3 font-semibold">Stok</th>
                      <th className="px-4 py-3 text-right font-semibold">
                        Aksi
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {products.map((product) => {
                      const lowStock =
                        product.stock > 0 && product.stock <= 5;
                      const outOfStock = product.stock === 0;

                      return (
                        <tr key={product.id} className="hover:bg-slate-50">
                          <td className="px-4 py-4">
                            <p className="font-semibold text-slate-800">
                              {product.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {product.description || 'Tanpa deskripsi'}
                            </p>
                          </td>

                          <td className="px-4 py-4 text-slate-600">
                            {product.category?.name || '-'}
                          </td>

                          <td className="px-4 py-4 font-medium text-slate-800">
                            {formatRupiah(product.price)}
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                outOfStock
                                  ? 'bg-red-100 text-red-700'
                                  : lowStock
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {outOfStock
                                ? 'Habis'
                                : lowStock
                                  ? `Menipis (${product.stock})`
                                  : product.stock}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex justify-end gap-2">
                              <Link
                                to={`/admin/products/${product.id}/edit`}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                              >
                                Edit
                              </Link>

                              <button
                                type="button"
                                onClick={() => handleDeactivate(product)}
                                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                              >
                                Nonaktifkan
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Pagination
                meta={meta}
                onChange={setPage}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}
