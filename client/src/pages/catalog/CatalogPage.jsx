
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { apiFetch, formatRupiah } from '../../services/api.js';
import { useCart } from '../../context/CartContext.jsx';

import PageHeader from '../../components/PageHeader.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Pagination from '../../components/Pagination.jsx';

const LIMIT = 8;

export default function CatalogPage() {
  const { addItem } = useCart();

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
  const [notice, setNotice] = useState('');

  // Mengambil daftar kategori.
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

  // Mengambil produk berdasarkan parameter pencarian dan filter.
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
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [search, categoryId, sortBy, order, page]);

  function handleSearch(value) {
    setSearch(value);
    setPage(1);
    setNotice('');
  }

  function handleCategoryChange(value) {
    setCategoryId(value);
    setPage(1);
  }

  function handleSortChange(value) {
    const [field, direction] = value.split('-');
    setSortBy(field);
    setOrder(direction);
    setPage(1);
  }

  function handleAddToCart(product) {
    const success = addItem(product, 1);

    if (success) {
      setNotice(`${product.name} berhasil ditambahkan ke keranjang.`);
    } else {
      setNotice('Produk tidak dapat ditambahkan. Periksa ketersediaan stok.');
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader title="Katalog Produk">
        <Link
          to="/cart"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Lihat Keranjang
        </Link>
      </PageHeader>

      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Temukan Produk Favoritmu
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Pilih produk yang tersedia dan masukkan ke keranjang.
          </p>
        </div>

        {/* Search dan filter */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Cari nama produk..."
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />

          <select
            value={categoryId}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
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
            onChange={(e) => handleSortChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
          >
            <option value="createdAt-desc">Produk Terbaru</option>
            <option value="name-asc">Nama A-Z</option>
            <option value="name-desc">Nama Z-A</option>
            <option value="price-asc">Harga Terendah</option>
            <option value="price-desc">Harga Tertinggi</option>
            <option value="stock-desc">Stok Terbanyak</option>
          </select>
        </div>
      </div>

      {/* Notifikasi keranjang */}
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="font-semibold"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Error */}
      <ErrorAlert error={error} onRetry={() => setPage((p) => p)} />

      {/* Loading */}
      {loading && <LoadingState text="Memuat katalog produk..." />}

      {/* Daftar produk */}
      {!loading && !error && (
        <>
          {products.length === 0 ? (
            <EmptyState text="Produk tidak ditemukan. Coba kata kunci atau kategori lain." />
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Menampilkan {products.length} produk
                  {meta ? ` dari ${meta.total} produk` : ''}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => {
                  const outOfStock = product.stock <= 0;

                  return (
                    <article
                      key={product.id}
                      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                      <div className="flex h-36 items-center justify-center bg-slate-50">
                        <span className="text-5xl">🛍️</span>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <p className="text-xs font-medium text-emerald-700">
                          {product.category?.name || 'Tanpa Kategori'}
                        </p>

                        <h3 className="mt-1 text-lg font-semibold text-slate-800">
                          {product.name}
                        </h3>

                        <p className="mt-2 line-clamp-2 min-h-10 text-sm text-slate-500">
                          {product.description || 'Tidak ada deskripsi produk.'}
                        </p>

                        <p className="mt-3 text-lg font-bold text-emerald-700">
                          {formatRupiah(product.price)}
                        </p>

                        <p
                          className={`mt-1 text-xs font-medium ${
                            outOfStock ? 'text-red-600' : 'text-slate-500'
                          }`}
                        >
                          {outOfStock
                            ? 'Stok habis'
                            : `Stok tersedia: ${product.stock}`}
                        </p>

                        <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                          <Link
                            to={`/products/${product.id}`}
                            className="rounded-lg border border-slate-300 px-2 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Detail
                          </Link>

                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => handleAddToCart(product)}
                            className="rounded-lg bg-emerald-600 px-2 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                          >
                            {outOfStock ? 'Habis' : 'Tambah'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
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
