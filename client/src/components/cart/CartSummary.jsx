// Person B — Kartu ringkasan pembelian & tombol checkout.
import { formatRupiah } from '../../services/api.js';

export default function CartSummary({
  itemCount,
  totalItems,
  estimatedTotal,
  hasStockIssue,
  submitting,
  onCheckout,
}) {
  const canCheckout = itemCount > 0 && !hasStockIssue && !submitting;

  return (
    <aside className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-slate-900">Ringkasan Pembelian</h2>

      <dl className="mt-4 space-y-2.5 text-sm">
        <div className="flex items-center justify-between text-slate-600">
          <dt>Jenis produk</dt>
          <dd className="font-medium text-slate-900">{itemCount} produk</dd>
        </div>
        <div className="flex items-center justify-between text-slate-600">
          <dt>Total barang</dt>
          <dd className="font-medium text-slate-900">{totalItems} item</dd>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base">
          <dt className="font-semibold text-slate-900">Perkiraan Total</dt>
          <dd className="text-lg font-bold text-emerald-700">{formatRupiah(estimatedTotal)}</dd>
        </div>
      </dl>

      <p className="mt-3 text-xs text-slate-500">
        Harga dan stok terbaru akan divalidasi ulang dan dihitung oleh server saat checkout diproses.
      </p>

      <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
        <strong>Kantin Kejujuran:</strong> Pembayaran dilakukan secara mandiri di tempat. Sistem mencatat
        transaksi dan memperbarui stok secara otomatis.
      </div>

      {hasStockIssue && (
        <p className="mt-3 text-xs font-medium text-red-600">
          Perbaiki atau hapus produk yang stoknya tidak mencukupi sebelum checkout.
        </p>
      )}

      <button
        type="button"
        onClick={onCheckout}
        disabled={!canCheckout}
        className="mt-5 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? 'Memproses checkout...' : 'Checkout Sekarang'}
      </button>
    </aside>
  );
}
