import PageHeader from '../../../components/PageHeader.jsx';

// Person C — Kelola Pesanan
export default function AdminOrderListPage() {
  // TODO Person C:
  // - GET /orders (semua) dengan search, filter status & tanggal (dropdown status dari GET /orders/statuses), sort, pagination
  return (
    <section>
      <PageHeader title="Kelola Pesanan" owner="Person C" />
    </section>
  );
}
