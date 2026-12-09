import PageHeader from '../../components/PageHeader.jsx';
import OrderListView from '../../components/orders/OrderListView.jsx';

// Person C - Riwayat Pembelian (buyer).
// Backend sudah menyaring agar hanya pesanan milik buyer yang login yang terkirim.
export default function OrderHistoryPage() {
  return (
    <section>
      <PageHeader title="Riwayat Pembelian" />
      <OrderListView />
    </section>
  );
}
