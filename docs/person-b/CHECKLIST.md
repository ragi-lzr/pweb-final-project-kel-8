# Checklist Person B — Cart & Checkout Transaction

Centang (`[x]`) hanya jika sudah diimplementasikan dan diverifikasi.

## Database

- [x] Struktur tabel `orders` (`id`, `user_id`, `total_amount`, `status`, `created_at`, `updated_at`) sesuai di `server/prisma/schema.prisma`
- [x] Struktur tabel `order_items` (`id`, `order_id`, `product_id`, `quantity`, `price`, `subtotal`, `@@unique([order_id, product_id])`) sesuai di `server/prisma/schema.prisma`
- [x] Pengurangan stok dilakukan saat checkout berhasil (selaras dengan aturan pengembalian stok Person C)
- [x] Baris `activity_logs` dengan `action: 'CHECKOUT'` (`oldStatus: null`, `newStatus: 'PENDING'`) ditulis dalam transaksi yang sama

## Backend

- [x] Endpoint `POST /api/checkout` dilindungi `authenticate` dan `authorize('BUYER')`
- [x] Validasi input (`items` tidak kosong, `productId` & `quantity` integer ≥ 1, penggabungan duplikat `productId`)
- [x] Validasi keberadaan produk, status `isActive`, dan jumlah stok terbaru di dalam transaksi
- [x] Perhitungan `price` (snapshot DB), `subtotal`, dan `totalAmount` dilakukan murni di backend
- [x] Pembuatan `orders`, `order_items`, pengurangan stok, dan pencatatan `activity_logs` dibungkus dalam satu `prisma.$transaction`
- [x] Pengurangan stok menggunakan `updateMany` bersyarat `stock >= quantity` & `isActive = true` (urutan `productId ASC` anti-deadlock)
- [x] Dukungan header `Idempotency-Key` untuk mencegah pemotongan stok dua kali akibat request ganda

## Frontend

- [x] `CartContext` global (`client/src/context/CartContext.jsx`) persisten di `localStorage` dan siap dipakai Person A (`useCart().addItem`)
- [x] `CartProvider` terpasang di `client/src/main.jsx` dan badge jumlah item tampil di `Navbar.jsx`
- [x] Halaman keranjang belanja (`/cart`) menampilkan daftar produk, harga, info stok, dan subtotal
- [x] Fitur mengubah jumlah barang (`-`, input angka, `+`) dengan batas stok
- [x] Fitur menghapus barang satuan dan mengosongkan keranjang
- [x] Ringkasan pembelian (jumlah jenis produk, total item, perkiraan total, info Kantin Kejujuran)
- [x] Tombol checkout mengirim `POST /api/checkout` dengan `Idempotency-Key` dan proteksi klik ganda
- [x] Tampilan hasil transaksi setelah checkout berhasil (`CheckoutSuccess.jsx`) dengan tautan ke Detail Pesanan (`/orders/:id`) dan Riwayat (`/orders`)
- [x] Penanganan error stok dari backend (`ErrorAlert`) beserta sinkronisasi angka stok pada baris item

## Pengujian

- [x] `npm run test:b` lulus (10 pemeriksaan otomatis di `server/scripts/uji-person-b.mjs`)
- [x] Uji checkout dengan stok mencukupi
- [x] Uji checkout dengan stok tidak mencukupi dan stok 0
- [x] Uji pembelian beberapa produk sekaligus
- [x] Uji perhitungan total harga di backend (tahan manipulasi harga dari client)
- [x] Uji rollback ketika salah satu item gagal diproses (validasi, update stok, dan pembuatan order)
- [x] Uji pencegahan stok berkurang dua kali akibat request ganda (`Idempotency-Key` dan race condition stok terbatas)
- [ ] Uji integrasi end-to-end dengan PostgreSQL & katalog Person A setelah modul Person A selesai
