import PageHeader from '../../components/PageHeader.jsx';

// Person C — Detail Pesanan
export default function OrderDetailPage() {
  // TODO Person C:
  // - const { id } = useParams(); GET /orders/:id
  // - tampilkan item, total, status, riwayat log; tombol batal (jika PENDING)
  // - admin: tombol konfirmasi / selesaikan
  return (
    <section>
      <PageHeader title="Detail Pesanan" owner="Person C" />
    </section>
  );
}
