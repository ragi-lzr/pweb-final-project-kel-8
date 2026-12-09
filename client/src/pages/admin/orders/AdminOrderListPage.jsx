import PageHeader from '../../../components/PageHeader.jsx';
import OrderListView from '../../../components/orders/OrderListView.jsx';

// Person C - Kelola Pesanan (admin). Semua pesanan, dengan pencarian & pengurutan.
export default function AdminOrderListPage() {
  return (
    <section>
      <PageHeader title="Kelola Pesanan" />
      <OrderListView showBuyer showSearch showSort />
    </section>
  );
}
