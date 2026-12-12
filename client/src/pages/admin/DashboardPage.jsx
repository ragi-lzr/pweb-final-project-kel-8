// Person D — dashboard monitoring admin.
// Semua angka dihitung di backend (agregasi database), halaman ini hanya menampilkan.
import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, formatRupiah } from '../../services/api.js';
import LoadingState from '../../components/LoadingState.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import ChartCard from '../../components/dashboard/ChartCard.jsx';
import StatusChart from '../../components/dashboard/StatusChart.jsx';
import SalesChart from '../../components/dashboard/SalesChart.jsx';
import TopProductsTable from '../../components/dashboard/TopProductsTable.jsx';
import CategoryTable from '../../components/dashboard/CategoryTable.jsx';
import DashboardFilter from '../../components/dashboard/DashboardFilter.jsx';

// Interval pembaruan otomatis (milidetik)
const REFRESH_INTERVAL = 10_000;

const EMPTY_FILTER = { from: '', to: '', categoryId: '', groupBy: 'day' };

// { from: '2026-12-01', to: '', categoryId: '2' } → "from=2026-12-01&categoryId=2"
// (nilai kosong tidak dikirim). Nama parameter sama dengan daftar pesanan Person C.
function toQueryString(filter) {
  const params = new URLSearchParams();
  if (filter.from) params.set('from', filter.from);
  if (filter.to) params.set('to', filter.to);
  if (filter.categoryId) params.set('categoryId', filter.categoryId);
  return params.toString();
}

export default function DashboardPage() {
  const [filter, setFilter] = useState(EMPTY_FILTER);
  const [data, setData] = useState(null); // hasil semua endpoint dashboard
  const [categories, setCategories] = useState([]); // null = endpoint kategori belum tersedia
  const [loading, setLoading] = useState(true); // muatan pertama / ganti filter
  const [refreshing, setRefreshing] = useState(false); // pembaruan otomatis di latar
  const [error, setError] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);

  // Nomor permintaan terakhir. Jika filter diganti saat permintaan lama belum selesai,
  // jawaban lama diabaikan agar tidak menimpa data yang lebih baru.
  const latestRequest = useRef(0);

  const query = toQueryString(filter);
  const groupBy = filter.groupBy;

  // silent = true → pembaruan otomatis: tampilkan indikator kecil saja, bukan spinner penuh
  const loadDashboard = useCallback(
    async (silent) => {
      const requestId = ++latestRequest.current;
      if (silent) setRefreshing(true);
      else setLoading(true);

      try {
        const suffix = query ? `&${query}` : '';
        // Lima endpoint dipanggil bersamaan
        const [summary, statuses, topProducts, sales, byCategory] = await Promise.all([
          apiFetch(`/dashboard/summary?${query}`),
          apiFetch(`/dashboard/status-distribution?${query}`),
          apiFetch(`/dashboard/top-products?limit=5${suffix}`),
          apiFetch(`/dashboard/sales?groupBy=${groupBy}${suffix}`),
          apiFetch(`/dashboard/by-category?${query}`),
        ]);
        if (requestId !== latestRequest.current) return; // sudah ada permintaan yang lebih baru

        setData({ summary, statuses, topProducts, sales, byCategory });
        setError(null);
        setUpdatedAt(new Date());
      } catch (err) {
        if (requestId !== latestRequest.current) return;
        setError(err);
        // Saat filter diganti lalu gagal (mis. tanggal tidak valid), jangan tampilkan angka lama
        // yang tidak sesuai filter. Saat refresh otomatis gagal, data terakhir tetap ditampilkan.
        if (!silent) setData(null);
      } finally {
        if (requestId === latestRequest.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [query, groupBy],
  );

  // Muat data saat halaman dibuka & setiap filter berubah, lalu perbarui otomatis
  useEffect(() => {
    loadDashboard(false);

    const intervalId = setInterval(() => {
      // Tidak perlu memperbarui saat tab browser sedang tidak dilihat
      if (document.visibilityState === 'visible') loadDashboard(true);
    }, REFRESH_INTERVAL);

    // Saat pengguna kembali ke tab ini, langsung ambil data terbaru
    function handleVisibility() {
      if (document.visibilityState === 'visible') loadDashboard(true);
    }
    document.addEventListener('visibilitychange', handleVisibility);

    // Cleanup: hentikan interval & listener saat filter berubah atau halaman ditinggalkan.
    // Tanpa ini, interval lama terus berjalan dan request menumpuk.
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadDashboard]);

  // Pilihan dropdown kategori diambil dari backend (endpoint milik Person A)
  useEffect(() => {
    apiFetch('/categories')
      .then((result) => setCategories(Array.isArray(result) ? result : result.data))
      .catch(() => setCategories(null));
  }, []);

  const summary = data?.summary;
  const hasOrders = summary && summary.totalOrders > 0;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">Dashboard</h1>
          <p className="text-sm text-navy/80">
            {updatedAt
              ? `Diperbarui pukul ${updatedAt.toLocaleTimeString('id-ID')} · otomatis tiap ${REFRESH_INTERVAL / 1000} detik`
              : 'Memuat data...'}
            {refreshing && <span className="ml-2 inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" />}
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadDashboard(true)}
          disabled={loading || refreshing}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          Muat ulang
        </button>
      </div>

      <DashboardFilter filter={filter} onChange={setFilter} onReset={() => setFilter(EMPTY_FILTER)} categories={categories} />

      {error && <ErrorAlert error={error} onRetry={() => loadDashboard(false)} />}

      {loading && !data ? (
        <LoadingState text="Memuat dashboard..." />
      ) : (
        summary && (
          <div className={`space-y-6 ${loading ? 'opacity-50' : ''}`}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Total transaksi" value={summary.totalOrders} hint="Semua status, sesuai filter" tone="aqua" />
              <StatCard label="Omzet" value={formatRupiah(summary.revenue)} hint="Dari order selesai" tone="pink" />
              <StatCard label="Item terjual" value={summary.soldItems} hint="Dari order selesai" tone="lilac" />
              <StatCard label="Produk tersedia" value={summary.availableProducts} hint="Aktif & stok > 0" tone="grass" />
            </div>

            {!hasOrders ? (
              <EmptyState text="Belum ada transaksi pada rentang ini." />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <ChartCard title="Distribusi status" subtitle="Jumlah order per status">
                    <StatusChart data={data.statuses} />
                  </ChartCard>
                  <ChartCard
                    title={`Penjualan per ${filter.groupBy === 'month' ? 'bulan' : 'hari'}`}
                    subtitle="Omzet dari order selesai"
                  >
                    {data.sales.length > 0 ? (
                      <SalesChart data={data.sales} />
                    ) : (
                      <EmptyState text="Belum ada order selesai." />
                    )}
                  </ChartCard>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <ChartCard title="Produk terlaris" subtitle="5 teratas dari order selesai">
                    {data.topProducts.length > 0 ? (
                      <TopProductsTable data={data.topProducts} />
                    ) : (
                      <EmptyState text="Belum ada produk terjual." />
                    )}
                  </ChartCard>
                  <ChartCard title="Penjualan per kategori" subtitle="Dari order selesai">
                    {data.byCategory.length > 0 ? (
                      <CategoryTable data={data.byCategory} />
                    ) : (
                      <EmptyState text="Belum ada penjualan." />
                    )}
                  </ChartCard>
                </div>
              </>
            )}
          </div>
        )
      )}
    </section>
  );
}
