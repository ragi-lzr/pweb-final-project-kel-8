
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { apiFetch, formatRupiah } from '../../services/api.js';
import { useCart } from '../../context/CartContext.jsx';

import PageHeader from '../../components/PageHeader.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      setLoading(true);
      setError(null);
      setProduct(null);
      setQuantity(1);

      try {
        const result = await apiFetch(`/products/${id}`);

        if (!cancelled) {
          setProduct(result.data);
        }
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  function handleAddToCart() {
    if (!product || product.stock <= 0) return;

    const success = addItem(product, quantity);

    setNotice(
      success
        ? `${product.name} (${quantity} item) berhasil ditambahkan ke keranjang.`
        : 'Produk gagal ditambahkan ke keranjang.'
    );
  }

  return (
    <section className="space-y-6">
      <PageHeader title="Detail Produk" />

      <Link
        to="/"
        className="inline-block text-sm font-medium text-emerald-700 hover:underline"
      >
        ← Kembali ke Katalog
      </Link>

      {loading && <LoadingState text="Memuat detail produk..." />}

      <ErrorAlert error={error} onRetry={() => window.location.reload()} />

      {!loading && !error && !product && (
        <EmptyState text="Produk tidak ditemukan." />
      )}

      {!loading && !error && product && (
        <div className="grid grid-cols-1 gap-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2 md:p-8">
          <div className="flex min-h-64 items-center justify-center rounded-xl bg-slate-50">
            <span className="text-8xl">🛍️</span>
          </div>

          <div className="flex flex-col">
            <p className="text-sm font-medium text-emerald-700">
              {product.category?.name || 'Tanpa Kategori'}
            </p>

            <h2 className="mt-2 text-3xl font-bold text-slate-800">
              {product.name}
            </h2>

            <p className="mt-4 leading-relaxed text-slate-600">
              {product.description || 'Tidak ada deskripsi produk.'}
            </p>

            <p className="mt-6 text-2xl font-bold text-emerald-700">
              {formatRupiah(product.price)}
            </p>

            <p
              className={`mt-2 text-sm font-medium ${
                product.stock > 0 ? 'text-slate-500' : 'text-red-600'
              }`}
            >
              {product.stock > 0
                ? `Stok tersedia: ${product.stock}`
                : 'Stok habis'}
            </p>

            {product.stock > 0 && (
              <div className="mt-6">
                <label
                  htmlFor="quantity"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Jumlah pembelian
                </label>

                <div className="flex w-fit items-center overflow-hidden rounded-lg border border-slate-300">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="px-4 py-2 hover:bg-slate-100 disabled:opacity-40"
                  >
                    −
                  </button>

                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    max={product.stock}
                    value={quantity}
                    onChange={(e) => {
                      const value = Number(e.target.value);
                      if (Number.isInteger(value)) {
                        setQuantity(
                          Math.min(product.stock, Math.max(1, value))
                        );
                      }
                    }}
                    className="w-16 border-x border-slate-300 py-2 text-center outline-none"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stock, q + 1))
                    }
                    disabled={quantity >= product.stock}
                    className="px-4 py-2 hover:bg-slate-100 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleAddToCart}
              className="mt-6 w-full rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {product.stock > 0 ? 'Tambah ke Keranjang' : 'Stok Habis'}
            </button>

            {notice && (
              <p role="status" className="mt-3 text-sm text-emerald-700">
                {notice}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
