// Person C - Detail Pesanan. Dipakai buyer (pesanan miliknya) dan admin (semua pesanan).
// Tombol yang muncul mengikuti allowedActions dari backend, jadi aturan status
// hanya ditulis di satu tempat (server/src/modules/orders/orders.rules.js).
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { apiFetch, formatRupiah } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import StatusBadge from '../../components/orders/StatusBadge.jsx';
import LoadingState from '../../components/LoadingState.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import { STATUS_INFO } from '../../components/dashboard/statusInfo.js';

const ACTION = {
  CONFIRM: { label: 'Konfirmasi pesanan', className: 'bg-blue-600 hover:bg-blue-700' },
  COMPLETE: { label: 'Selesaikan pesanan', className: 'bg-emerald-600 hover:bg-emerald-700' },
  CANCEL: { label: 'Batalkan pesanan', className: 'bg-red-600 hover:bg-red-700' },
};

const LOG_LABEL = {
  CHECKOUT: 'Pesanan dibuat',
  CONFIRM: 'Pesanan dikonfirmasi',
  COMPLETE: 'Pesanan diselesaikan',
  CANCEL: 'Pesanan dibatalkan',
};

function formatDateTime(value) {
  return new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  // Admin kembali ke /admin/orders; /orders adalah rute khusus buyer
  const backTo = user?.role === 'ADMIN' ? '/admin/orders' : '/orders';
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(null); // aksi yang sedang diproses
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    apiFetch(`/orders/${id}`)
      .then((data) => { if (active) setOrder(data); })
      .catch((err) => { if (active) setError(err); })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [id, reloadKey]);

  async function runAction(action) {
    if (action === 'CANCEL' && !window.confirm('Batalkan pesanan ini? Stok produk akan dikembalikan.')) return;

    setBusy(action);
    setActionError(null);
    try {
      // Kedua endpoint membalas detail pesanan terbaru, jadi tampilan langsung ikut berubah
      const updated = action === 'CANCEL'
        ? await apiFetch(`/orders/${id}/cancel`, { method: 'POST' })
        : await apiFetch(`/orders/${id}/status`, {
          method: 'PATCH',
          body: { status: action === 'CONFIRM' ? 'CONFIRMED' : 'COMPLETED' },
        });
      setOrder(updated);
    } catch (err) {
      setActionError(err);
      // 409 berarti status pesanan sudah diubah permintaan lain. Muat ulang detailnya
      // supaya tombol yang tampil tidak menjanjikan aksi yang sudah pasti gagal.
      if (err.status === 409) setReloadKey((key) => key + 1);
    } finally {
      setBusy(null);
    }
  }

  if (loading && !order) return <LoadingState text="Memuat detail pesanan..." />;
  if (error) {
    return (
      <section>
        <PageHeader title="Detail Pesanan" />
        <ErrorAlert error={error} onRetry={() => setReloadKey((key) => key + 1)} />
        <Link to={backTo} className="mt-4 inline-block text-emerald-700 underline">Kembali ke daftar pesanan</Link>
      </section>
    );
  }
  if (!order) return null;

  return (
    <section>
      <PageHeader title={`Pesanan #${order.id}`}>
        <StatusBadge status={order.status} />
      </PageHeader>

      <dl className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-slate-500">Tanggal pembelian</dt>
          <dd className="font-medium">{formatDateTime(order.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-500">Pembeli</dt>
          <dd className="font-medium">{order.buyer.name}</dd>
          <dd className="text-xs text-slate-500">{order.buyer.email}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-500">Total</dt>
          <dd className="text-xl font-bold">{formatRupiah(order.totalAmount)}</dd>
        </div>
      </dl>

      <h2 className="mb-2 text-lg font-semibold">Barang yang dibeli</h2>
      <div className="mb-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Produk</th>
              <th className="px-4 py-3 text-right">Harga</th>
              <th className="px-4 py-3 text-right">Jumlah</th>
              <th className="px-4 py-3 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-medium">{item.product.name}</td>
                {/* harga disimpan saat checkout, jadi tidak ikut berubah kalau harga produk diubah */}
                <td className="px-4 py-3 text-right text-slate-600">{formatRupiah(item.price)}</td>
                <td className="px-4 py-3 text-right">{item.quantity}</td>
                <td className="px-4 py-3 text-right font-medium">{formatRupiah(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-slate-200">
            <tr>
              <td colSpan={3} className="px-4 py-3 text-right font-medium">Total</td>
              <td className="px-4 py-3 text-right text-base font-bold">{formatRupiah(order.totalAmount)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {actionError && <div className="mb-4"><ErrorAlert error={actionError} /></div>}

      {order.allowedActions.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-3">
          {order.allowedActions.map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => runAction(action)}
              disabled={busy !== null}
              className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${ACTION[action].className}`}
            >
              {busy === action ? 'Memproses...' : ACTION[action].label}
            </button>
          ))}
        </div>
      )}

      <h2 className="mb-2 text-lg font-semibold">Riwayat status</h2>
      <ol className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        {order.logs.map((log) => (
          <li key={log.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="font-medium">{LOG_LABEL[log.action] ?? log.action}</span>
            {log.oldStatus && (
              <span className="text-slate-500">
                {STATUS_INFO[log.oldStatus]?.label ?? log.oldStatus} &rarr; {STATUS_INFO[log.newStatus]?.label ?? log.newStatus}
              </span>
            )}
            <span className="text-slate-500">oleh {log.actor.name}</span>
            <span className="ml-auto text-xs text-slate-400">{formatDateTime(log.createdAt)}</span>
          </li>
        ))}
      </ol>

      <Link to={backTo} className="mt-6 inline-block text-emerald-700 underline">Kembali ke daftar pesanan</Link>
    </section>
  );
}
