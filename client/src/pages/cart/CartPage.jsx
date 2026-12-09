// Person B — Halaman Keranjang Belanja & Checkout.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { apiFetch } from '../../services/api.js';
import { useCart } from '../../context/CartContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import CartItemRow from '../../components/cart/CartItemRow.jsx';
import CartSummary from '../../components/cart/CartSummary.jsx';
import CheckoutSuccess from '../../components/cart/CheckoutSuccess.jsx';

function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function CartPage() {
  const {
    items,
    itemCount,
    totalItems,
    estimatedTotal,
    updateQuantity,
    incrementItem,
    decrementItem,
    removeItem,
    clearCart,
    syncStockFromErrors,
  } = useCart();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [completedOrder, setCompletedOrder] = useState(null);

  // Lock sinkron + Idempotency-Key untuk mencegah pengiriman request checkout ganda
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef(generateIdempotencyKey());

  // Setiap kali isi keranjang berubah, buat Idempotency-Key baru dan bersihkan error lama
  const cartSignature = items.map((item) => `${item.productId}:${item.quantity}`).join('|');
  useEffect(() => {
    idempotencyKeyRef.current = generateIdempotencyKey();
    setError(null);
  }, [cartSignature]);

  const hasStockIssue = items.some(
    (item) => item.stock !== null && (item.stock <= 0 || item.quantity > item.stock),
  );

  function handleClearCart() {
    if (window.confirm('Kosongkan seluruh isi keranjang belanja?')) {
      clearCart();
      setError(null);
    }
  }

  async function handleCheckout() {
    if (submittingRef.current || items.length === 0 || hasStockIssue) return;

    submittingRef.current = true;
    setSubmitting(true);
    setError(null);

    try {
      const payload = {
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      };

      const order = await apiFetch('/checkout', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKeyRef.current },
        body: payload,
      });

      setCompletedOrder(order);
      clearCart();
      idempotencyKeyRef.current = generateIdempotencyKey();
    } catch (err) {
      setError(err);
      if (err.errors?.length > 0) {
        syncStockFromErrors(err.errors);
      }
      // Jika gagal karena validasi/stok (400/404/409), buat key baru untuk percobaan berikutnya
      if (err.status && err.status < 500) {
        idempotencyKeyRef.current = generateIdempotencyKey();
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (completedOrder) {
    return (
      <section>
        <PageHeader title="Hasil Transaksi" />
        <CheckoutSuccess order={completedOrder} />
      </section>
    );
  }

  return (
    <section>
      <PageHeader title="Keranjang Belanja">
        {items.length > 0 && (
          <button
            type="button"
            onClick={handleClearCart}
            disabled={submitting}
            className="text-sm font-medium text-red-600 hover:text-red-700 hover:underline disabled:opacity-40"
          >
            Kosongkan keranjang
          </button>
        )}
      </PageHeader>

      {error && (
        <div className="mb-5">
          <ErrorAlert error={error} />
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState text="Keranjang belanja kamu masih kosong.">
          <Link
            to="/"
            className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Jelajahi Katalog Produk
          </Link>
        </EmptyState>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
          <div className="space-y-3 lg:col-span-2">
            {items.map((item) => (
              <CartItemRow
                key={item.productId}
                item={item}
                disabled={submitting}
                onIncrement={incrementItem}
                onDecrement={decrementItem}
                onChangeQuantity={updateQuantity}
                onRemove={removeItem}
              />
            ))}

            <div className="pt-2">
              <Link to="/" className="text-sm font-medium text-emerald-700 hover:underline">
                &larr; Tambah produk lain dari katalog
              </Link>
            </div>
          </div>

          <CartSummary
            itemCount={itemCount}
            totalItems={totalItems}
            estimatedTotal={estimatedTotal}
            hasStockIssue={hasStockIssue}
            submitting={submitting}
            onCheckout={handleCheckout}
          />
        </div>
      )}
    </section>
  );
}
