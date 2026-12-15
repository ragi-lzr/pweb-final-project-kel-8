# Proposal Final Project — Kantin Kejujuran

**Mata Kuliah:** Pemrograman Web (ET234305)
**Kelompok:** A8
**Judul:** Kantin Kejujuran — Sistem Informasi Pengelolaan dan Pemesanan Produk Kantin

| Nama | NRP | Peran |
|---|---|---|
| Arrumanta Ekna | 502725044 | Person D — Autentikasi & Dashboard |
| Razanah Aulia | 502725127 | Person A — Produk & Kategori |
| Muhammad Nadhif | 5027251084 | Person B — Keranjang & Checkout |
| Ryan Adya Purwanto | 5027231046 | Person C — Pesanan & Riwayat Pembelian |

---

## 1. Latar Belakang

Kantin kejujuran adalah kantin tanpa penjaga. Pembeli mengambil barang sendiri,
menghitung sendiri, dan membayar sendiri ke kotak yang disediakan.

Model ini murah dijalankan, tetapi menimbulkan satu persoalan yang sulit
diselesaikan secara manual: **tidak ada yang tahu apakah uang yang masuk cocok
dengan barang yang diambil.** Ketika terjadi selisih, pengelola tidak punya
catatan apa pun untuk menelusurinya.

Pencatatan di buku tulis juga tidak menyelesaikan masalah, karena pembeli yang
tidak jujur juga tidak akan mengisi buku itu dengan benar, dan pengelola tetap
harus menghitung stok fisik satu per satu untuk mengetahui selisihnya.

## 2. Rumusan Masalah

1. Informasi produk, harga, dan ketersediaan tidak tersedia bagi pembeli secara terpusat.
2. Pencatatan stok masih manual sehingga rawan salah dan sulit diaudit.
3. Tidak ada catatan transaksi yang bisa dicocokkan dengan uang yang masuk.
4. Tidak ada jejak siapa yang memeriksa transaksi dan kapan diperiksa.

## 3. Tujuan

1. Menyediakan katalog produk yang dapat diakses pembeli secara mandiri.
2. Memusatkan pengelolaan produk, kategori, dan stok pada satu sistem.
3. Mencatat setiap pemesanan sebagai transaksi berstatus yang dapat ditelusuri.
4. Menyediakan jejak perubahan status sehingga selisih dapat diaudit.
5. Menyajikan ringkasan penjualan bagi pengelola.

## 4. Solusi yang Ditawarkan

Aplikasi web dengan dua peran pengguna.

**Pembeli** membuka katalog, memasukkan produk ke keranjang, lalu melakukan
checkout. Checkout tidak memindahkan uang, melainkan **mencatat** apa yang
diambil beserta harga saat itu. Pembayaran tetap dilakukan secara mandiri di
tempat.

**Admin** melihat seluruh pesanan yang masuk, mencocokkan uang di kotak dengan
transaksi yang tercatat, lalu menandai pesanan sebagai cocok atau membatalkannya.
Setiap tindakan tersebut tercatat beserta pelakunya.

Dengan begitu, selisih antara uang dan barang berubah dari sesuatu yang tidak
terlihat menjadi daftar transaksi yang bisa diperiksa satu per satu.

## 5. Ruang Lingkup

### Termasuk

- Autentikasi pengguna dengan dua peran, BUYER dan ADMIN
- Pengelolaan kategori dan produk, termasuk stok
- Katalog produk dengan pencarian, filter, pengurutan, dan pagination
- Keranjang belanja per akun
- Checkout dengan pengurangan stok di dalam transaksi basis data
- Siklus status pesanan dengan percabangan keputusan
- Riwayat pembelian bagi pembeli dan pengelolaan pesanan bagi admin
- Jejak perubahan status pesanan
- Dashboard ringkasan penjualan

### Tidak Termasuk

- Integrasi pembayaran digital atau payment gateway. Pembayaran dilakukan
  mandiri di tempat, sesuai konsep kantin kejujuran. Sistem hanya mencatat
  transaksi, tidak memproses uang.
- Pengiriman barang. Barang diambil langsung oleh pembeli.
- Aplikasi mobile native.
- Notifikasi surel atau pesan singkat.

## 6. Pengguna Sasaran

| Pengguna | Kebutuhan |
|---|---|
| Pembeli (BUYER) | Melihat produk dan harga, memesan, melihat riwayat pembeliannya sendiri |
| Pengelola (ADMIN) | Mengelola produk dan stok, memeriksa dan menindaklanjuti pesanan, melihat ringkasan penjualan |

## 7. Fitur Utama

### Pembeli
- Registrasi dan login
- Katalog produk dengan pencarian, filter kategori, pengurutan, dan pagination
- Detail produk
- Keranjang belanja yang bertahan per akun
- Checkout
- Riwayat pembelian
- Detail pesanan beserta riwayat statusnya
- Pembatalan pesanan yang belum dikonfirmasi

### Admin
- Seluruh kemampuan pembeli dalam hal melihat data
- CRUD kategori dan produk
- Daftar seluruh pesanan dengan pencarian, filter status dan tanggal,
  pengurutan, serta pagination
- Konfirmasi dan penyelesaian pesanan
- Pembatalan pesanan dengan pengembalian stok otomatis
- Dashboard ringkasan penjualan, distribusi status, dan produk terlaris

## 8. Teknologi

| Lapisan | Teknologi |
|---|---|
| Frontend | React, React Router, Tailwind CSS, Vite |
| Backend | Node.js, Express |
| Basis data | PostgreSQL |
| ORM | Prisma |
| Autentikasi | JSON Web Token |

## 9. Rancangan Basis Data

Enam tabel: `users`, `categories`, `products`, `orders`, `order_items`, dan
`activity_logs`. Relasi banyak ke banyak antara `orders` dan `products`
diwujudkan melalui tabel penghubung `order_items`.

Rincian lengkap beserta diagram ada di [`erd.md`](erd.md).

## 10. Proses Bisnis

Rincian alur dan aturan bisnis ada di [`business-process.md`](business-process.md).

## 11. Pembagian Tugas

Rincian pembagian per anggota ada di [`team-division.md`](team-division.md).
