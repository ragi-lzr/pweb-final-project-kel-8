import PageHeader from '../../components/PageHeader.jsx';

// Person A — Katalog Produk
export default function CatalogPage() {
  // TODO Person A:
  // - ambil GET /products dengan search, filter kategori (dropdown dari GET /categories), sort, pagination
  // - tampilkan kartu produk (nama, harga, stok); stok 0 → tombol beli nonaktif
  // - keadaan memuat / kosong / error
  return (
    <section>
      <PageHeader title="Katalog Produk" owner="Person A" />
    </section>
  );
}
