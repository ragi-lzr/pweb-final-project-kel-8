import PageHeader from '../../components/PageHeader.jsx';

// Person C — Riwayat Pembelian
export default function OrderHistoryPage() {
  // TODO Person C:
  // - GET /orders (milik buyer) dengan filter status, tanggal, pagination
  // - tampilkan tanggal, status, total; klik → /orders/:id
  return (
    <section>
      <PageHeader title="Riwayat Pembelian" owner="Person C" />
    </section>
  );
}
