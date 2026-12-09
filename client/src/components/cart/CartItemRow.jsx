// Person B — Baris item pada halaman keranjang belanja.
import { Link } from 'react-router';
import { formatRupiah } from '../../services/api.js';

export default function CartItemRow({
  item,
  disabled,
  onIncrement,
  onDecrement,
  onChangeQuantity,
  onRemove,
}) {
  const isOutOfStock = item.stock !== null && item.stock <= 0;
  const exceedsStock = item.stock !== null && item.stock > 0 && item.quantity > item.stock;
  const atMaxStock = item.stock !== null && item.quantity >= item.stock;
  const subtotal = item.price * item.quantity;

  function handleInputChange(e) {
    const raw = e.target.value;
    if (raw === '') return;
    const parsed = parseInt(raw, 10);
    if (Number.isInteger(parsed) && parsed >= 1) {
      onChangeQuantity(item.productId, parsed);
    }
  }

  return (
    <div
      className={`flex flex-col gap-4 rounded-xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between ${
        isOutOfStock || exceedsStock ? 'border-red-300 bg-red-50/40' : 'border-slate-200'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/products/${item.productId}`}
            className="font-semibold text-slate-900 hover:text-emerald-700 hover:underline"
          >
            {item.name}
          </Link>
          {item.categoryName && (
            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {item.categoryName}
            </span>
          )}
        </div>

        <p className="mt-1 text-sm text-slate-600">
          {formatRupiah(item.price)} <span className="text-slate-400">/ item</span>
        </p>

        {item.stock !== null && (
          <p className={`mt-1 text-xs font-medium ${isOutOfStock || exceedsStock ? 'text-red-600' : 'text-slate-500'}`}>
            {isOutOfStock
              ? 'Stok habis — hapus produk ini untuk melanjutkan checkout'
              : exceedsStock
                ? `Stok tersisa ${item.stock}, kurangi jumlah pembelian`
                : `Stok tersedia: ${item.stock}`}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
        <div className="flex items-center rounded-lg border border-slate-300 bg-white">
          <button
            type="button"
            onClick={() => onDecrement(item.productId)}
            disabled={disabled}
            aria-label={`Kurangi jumlah ${item.name}`}
            className="px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            &minus;
          </button>
          <input
            type="number"
            min={1}
            max={item.stock !== null && item.stock > 0 ? item.stock : undefined}
            value={item.quantity}
            disabled={disabled || isOutOfStock}
            onChange={handleInputChange}
            aria-label={`Jumlah ${item.name}`}
            className="w-14 border-x border-slate-200 py-1.5 text-center text-sm font-medium focus:outline-none disabled:bg-slate-50"
          />
          <button
            type="button"
            onClick={() => onIncrement(item.productId)}
            disabled={disabled || isOutOfStock || atMaxStock}
            aria-label={`Tambah jumlah ${item.name}`}
            className="px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            +
          </button>
        </div>

        <div className="min-w-28 text-right">
          <p className="text-xs text-slate-400">Subtotal</p>
          <p className="font-semibold text-slate-900">{formatRupiah(subtotal)}</p>
        </div>

        <button
          type="button"
          onClick={() => onRemove(item.productId)}
          disabled={disabled}
          className="text-sm font-medium text-red-600 hover:text-red-700 hover:underline disabled:opacity-40"
        >
          Hapus
        </button>
      </div>
    </div>
  );
}
