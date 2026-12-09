// Person B — Tampilan hasil transaksi setelah checkout berhasil.
import { Link } from 'react-router';
import { formatRupiah } from '../../services/api.js';
import StatusBadge from '../orders/StatusBadge.jsx';

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function CheckoutSuccess({ order }) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Checkout Berhasil!</h2>
            <p className="mt-1 text-sm text-emerald-800">
              Transaksi <strong>#{order.id}</strong> telah dicatat dan stok produk berhasil diperbarui.
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-3 text-sm text-emerald-800">
          Silakan lakukan pembayaran mandiri di kotak kasir Kantin Kejujuran sebesar{' '}
          <strong>{formatRupiah(order.totalAmount)}</strong>.
        </p>
      </div>

      <dl className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-slate-500">Nomor Pesanan</dt>
          <dd className="font-semibold text-slate-900">#{order.id}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-500">Waktu Transaksi</dt>
          <dd className="font-medium text-slate-900">{formatDateTime(order.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-500">Total Pembayaran</dt>
          <dd className="text-xl font-bold text-emerald-700">{formatRupiah(order.totalAmount)}</dd>
        </div>
      </dl>

      <div>
        <h3 className="mb-2 text-base font-semibold text-slate-900">Rincian Barang yang Dibeli</h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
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
                <tr key={item.id ?? item.productId}>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {item.product?.name ?? `Produk #${item.productId}`}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">{formatRupiah(item.price)}</td>
                  <td className="px-4 py-3 text-right">{item.quantity}</td>
                  <td className="px-4 py-3 text-right font-medium text-slate-900">{formatRupiah(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50">
              <tr>
                <td colSpan={3} className="px-4 py-3 text-right font-semibold">Total</td>
                <td className="px-4 py-3 text-right text-base font-bold text-emerald-700">
                  {formatRupiah(order.totalAmount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to={`/orders/${order.id}`}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          Lihat Detail Pesanan
        </Link>
        <Link
          to="/orders"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Riwayat Pembelian
        </Link>
        <Link
          to="/"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Kembali ke Katalog
        </Link>
      </div>
    </div>
  );
}
