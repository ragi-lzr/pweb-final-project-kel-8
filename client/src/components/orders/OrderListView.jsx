// Person C - tampilan daftar pesanan, dipakai dua halaman:
// - Riwayat Pembelian buyer: GET /orders hanya mengembalikan pesanan miliknya
// - Kelola Pesanan admin: semua pesanan, plus pencarian & pengurutan
// Isi tabelnya sama, jadi perbedaannya cukup lewat props.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { apiFetch, formatRupiah } from '../../services/api.js';
import { STATUS_INFO } from '../dashboard/statusInfo.js';
import StatusBadge from './StatusBadge.jsx';
import Pagination from '../Pagination.jsx';
import LoadingState from '../LoadingState.jsx';
import ErrorAlert from '../ErrorAlert.jsx';
import EmptyState from '../EmptyState.jsx';

const EMPTY_FILTER = { search: '', status: '', from: '', to: '', sortBy: 'createdAt', order: 'desc' };
const PAGE_SIZE = 10;

const SORT_LABEL = {
  'createdAt:desc': 'Terbaru',
  'createdAt:asc': 'Terlama',
  'totalAmount:desc': 'Total terbesar',
  'totalAmount:asc': 'Total terkecil',
};

// "9 Des 2026, 14.30"
function formatDateTime(value) {
  return new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

function buildQuery(filter, page, { showSearch, showSort }) {
  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (showSearch && filter.search) params.set('search', filter.search);
  if (filter.status) params.set('status', filter.status);
  if (filter.from) params.set('from', filter.from);
  if (filter.to) params.set('to', filter.to);
  if (showSort) {
    params.set('sortBy', filter.sortBy);
    params.set('order', filter.order);
  }
  return params.toString();
}

export default function OrderListView({ showBuyer = false, showSearch = false, showSort = false }) {
  const [filter, setFilter] = useState(EMPTY_FILTER);
  const [searchInput, setSearchInput] = useState(''); // dipakai saat form pencarian dikirim
  const [page, setPage] = useState(1);
  const [statuses, setStatuses] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const query = buildQuery(filter, page, { showSearch, showSort });

  useEffect(() => {
    // active mencegah respons lama menimpa respons terbaru saat filter cepat diganti
    let active = true;
    setLoading(true);
    setError(null);

    apiFetch(`/orders?${query}`)
      .then((data) => { if (active) setResult(data); })
      .catch((err) => { if (active) setError(err); })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [query, reloadKey]);

  // Pilihan status diambil dari backend agar selalu sama dengan enum database
  useEffect(() => {
    apiFetch('/orders/statuses')
      .then(setStatuses)
      .catch(() => setStatuses([]));
  }, []);

  // Setiap perubahan filter kembali ke halaman 1, supaya hasilnya tidak kosong
  // hanya karena posisi halaman lama melebihi jumlah data yang baru.
  function updateFilter(changes) {
    setFilter((current) => ({ ...current, ...changes }));
    setPage(1);
  }

  function handleReset() {
    setFilter(EMPTY_FILTER);
    setSearchInput('');
    setPage(1);
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    updateFilter({ search: searchInput.trim() });
  }

  const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';
  const orders = result?.data ?? [];

  return (
    <>
      <div className="mb-4 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        {showSearch && (
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari nomor pesanan, nama pembeli, atau nama produk"
              aria-label="Cari pesanan"
              className={inputClass}
            />
            <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
              Cari
            </button>
          </form>
        )}

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <label className="text-sm">
            <span className="mb-1 block text-slate-600">Status</span>
            <select
              value={filter.status}
              onChange={(event) => updateFilter({ status: event.target.value })}
              className={inputClass}
            >
              <option value="">Semua status</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {STATUS_INFO[status]?.label ?? status}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm">
            <span className="mb-1 block text-slate-600">Dari tanggal</span>
            <input type="date" value={filter.from} onChange={(event) => updateFilter({ from: event.target.value })} className={inputClass} />
          </label>

          <label className="text-sm">
            <span className="mb-1 block text-slate-600">Sampai tanggal</span>
            <input type="date" value={filter.to} onChange={(event) => updateFilter({ to: event.target.value })} className={inputClass} />
          </label>

          {showSort ? (
            <label className="text-sm">
              <span className="mb-1 block text-slate-600">Urutkan</span>
              <select
                value={`${filter.sortBy}:${filter.order}`}
                onChange={(event) => {
                  const [sortBy, order] = event.target.value.split(':');
                  updateFilter({ sortBy, order });
                }}
                className={inputClass}
              >
                {Object.entries(SORT_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          ) : (
            <div />
          )}
        </div>

        <button type="button" onClick={handleReset} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">
          Reset filter
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => setReloadKey((key) => key + 1)} />}

      {loading && !result && <LoadingState text="Memuat pesanan..." />}

      {!error && result && orders.length === 0 && (
        <EmptyState text="Tidak ada pesanan yang cocok dengan filter ini." />
      )}

      {!error && orders.length > 0 && (
        <div className={`rounded-xl border border-slate-200 bg-white ${loading ? 'opacity-60' : ''}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Pesanan</th>
                  <th className="px-4 py-3">Tanggal</th>
                  {showBuyer && <th className="px-4 py-3">Pembeli</th>}
                  <th className="px-4 py-3">Barang</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3 font-medium">#{order.id}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDateTime(order.createdAt)}</td>
                    {showBuyer && (
                      <td className="px-4 py-3">
                        <p className="font-medium">{order.buyer?.name}</p>
                        <p className="text-xs text-slate-500">{order.buyer?.email}</p>
                      </td>
                    )}
                    <td className="px-4 py-3 text-slate-600">
                      <p>{order.totalQuantity} barang</p>
                      <p className="text-xs text-slate-500">
                        {order.productNames.slice(0, 2).join(', ')}
                        {order.productNames.length > 2 && ` +${order.productNames.length - 2} lainnya`}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatRupiah(order.totalAmount)}</td>
                    <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/orders/${order.id}`} className="font-medium text-emerald-700 underline">
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination meta={result?.meta} onChange={setPage} />
    </>
  );
}
