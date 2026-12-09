import PageHeader from '../../components/PageHeader.jsx';

// Person B — Keranjang
export default function CartPage() {
  // TODO Person B:
  // - tampilkan item keranjang, ubah jumlah, hapus item, ringkasan total (perkiraan)
  // - tombol checkout → POST /checkout { items: [{ productId, quantity }] }
  // - tampilkan hasil transaksi / error stok dari API
  return (
    <section>
      <PageHeader title="Keranjang" owner="Person B" />
    </section>
  );
}
