# Kantin Kejujuran

Sistem Informasi Pengelolaan dan Pemesanan Produk Kantin berbasis web.

Final Project Mata Kuliah **Pemrograman Web (ET234305)** — **Kelompok A8**.

| Nama | NRP | Peran |
|---|---|---|
| Razanah Aulia | 502725127 | Person A — Produk & Kategori |
| Muhammad Nadhif | 5027251084 | Person B — Keranjang & Checkout |
| Ryan Adya Purwanto | 5027231046 | Person C — Pesanan & Riwayat Pembelian |
| Arrumanta Ekna | 502725044 | Person D — Autentikasi & Dashboard |

---

## 1. Analisis Permasalahan

Kantin kejujuran adalah kantin tanpa penjaga. Pembeli mengambil barang sendiri,
menghitung sendiri, dan membayar sendiri ke kotak yang disediakan.

Persoalan utamanya bukan stok, melainkan **tidak ada yang tahu apakah uang yang
masuk cocok dengan barang yang diambil.** Saat terjadi selisih, pengelola tidak
memiliki catatan apa pun untuk menelusurinya.

Sistem ini menjawabnya dengan mengubah setiap pengambilan barang menjadi
transaksi berstatus yang tercatat, lengkap dengan jejak siapa yang memeriksanya
dan kapan. Selisih yang tadinya tidak terlihat menjadi daftar transaksi yang
bisa diperiksa satu per satu.

Uraian lengkap ada di [`docs/proposal.md`](docs/proposal.md).

> **Catatan ruang lingkup.** Sistem ini tidak memproses pembayaran. Tidak ada
> integrasi payment gateway. Pembayaran tetap dilakukan secara mandiri di tempat,
> sesuai konsep kantin kejujuran. Sistem hanya mencatat transaksinya.

---

## 2. Rancangan Basis Data

Enam tabel: `users`, `categories`, `products`, `orders`, `order_items`, dan
`activity_logs`. Relasi banyak ke banyak antara `orders` dan `products`
diwujudkan lewat tabel penghubung `order_items` dengan `@@unique([orderId, productId])`.

Diagram dan penjelasan tiap kolom ada di **[`docs/erd.md`](docs/erd.md)**.
Sumber kebenarannya `server/prisma/schema.prisma`.

---

## 3. Proses Bisnis dan Status Pesanan

```
                    ┌─→ DIKONFIRMASI ─→ SELESAI
MENUNGGU ──────────┤
                    └─→ DIBATALKAN
```

| Status | Arti |
|---|---|
| `PENDING` | Baru checkout. Stok sudah dipotong, uang diharapkan sudah masuk kotak |
| `CONFIRMED` | Admin sudah mencocokkan uang di kotak dengan transaksi tercatat |
| `COMPLETED` | Transaksi tuntas. Hanya status ini yang dihitung sebagai omzet |
| `CANCELLED` | Pesanan batal. Stok dikembalikan otomatis |

Percabangan keputusan berada pada status `PENDING`: admin memutuskan
mengkonfirmasi atau membatalkan. `COMPLETED` dan `CANCELLED` adalah status akhir.

Alur lengkap dan aturan bisnisnya ada di
[`docs/business-process.md`](docs/business-process.md).

---

## 4. Teknologi

| Lapisan | Teknologi |
|---|---|
| Frontend | React, React Router, Tailwind CSS, Vite |
| Backend | Node.js, Express |
| Basis data | PostgreSQL |
| ORM | Prisma |
| Autentikasi | JSON Web Token |

### Struktur Proyek

```text
client/    Aplikasi frontend
server/    Aplikasi backend
docs/      Dokumentasi proyek
```

---

## 5. Fitur

### Pembeli
- Registrasi dan login
- Katalog produk dengan pencarian, filter kategori, pengurutan, pagination
- Detail produk
- Keranjang belanja yang bertahan per akun
- Checkout
- Riwayat pembelian beserta filter status dan tanggal
- Detail pesanan beserta riwayat perubahan statusnya
- Pembatalan pesanan yang masih berstatus Menunggu

### Admin
- CRUD kategori dan produk
- Pengelolaan stok
- Daftar seluruh pesanan dengan pencarian, filter, pengurutan, pagination
- Konfirmasi dan penyelesaian pesanan
- Pembatalan pesanan dengan pengembalian stok otomatis
- Dashboard ringkasan penjualan, distribusi status, dan produk terlaris

---

## 6. Cara Menjalankan

**Kebutuhan:** Node.js >= 22.12 dan PostgreSQL.

### Backend (http://localhost:5000)

```bash
cd server
cp .env.example .env        # isi DATABASE_URL, JWT_SECRET, SEED_PASSWORD
npm install                 # sekaligus menjalankan prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

### Frontend (http://localhost:5173)

```bash
cd client
npm install
npm run dev
```

### Akun Demo

Kata sandi seluruh akun sama dengan nilai `SEED_PASSWORD` di `.env`.

| Surel | Peran |
|---|---|
| `admin@kantin.test` | ADMIN |
| `budi@kantin.test` | BUYER |
| `sari@kantin.test` | BUYER |

---

## 7. Dokumentasi API

Seluruh endpoint beserta parameter, bentuk respons, dan kode statusnya ada di
**[`docs/api-contract.md`](docs/api-contract.md)**.

Ringkasnya, base URL `http://localhost:5000/api` dengan enam kelompok endpoint:
`/auth`, `/categories`, `/products`, `/checkout`, `/orders`, dan `/dashboard`.

---

## 8. Skenario Pengujian

Tiga skenario utama. Bukti tangkapan layar lengkap beserta skenario lainnya ada
di [`docs/person-c/BUKTI-UJI.md`](docs/person-c/BUKTI-UJI.md).

### Skenario 1: Pembatalan pesanan mengembalikan stok

| | |
|---|---|
| **Tujuan** | Memastikan stok yang dipotong saat checkout kembali utuh saat pesanan dibatalkan |
| **Langkah** | 1. Catat stok awal produk di basis data. 2. Pembeli melakukan checkout. 3. Admin membuka detail pesanan dan menekan Batalkan pesanan. 4. Periksa kembali stok produk |
| **Hasil diharapkan** | Status pesanan menjadi Dibatalkan dan stok kembali ke angka semula |
| **Hasil nyata** | Pesanan berisi 3 Kopi Susu Botol dibatalkan, stok naik dari 37 menjadi 40 |
| **Bukti** | `docs/person-c/screenshots/04-stok-sebelum-pembatalan.png`, `06-pesanan-dibatalkan.png`, `07-stok-sesudah-pembatalan.png` |

### Skenario 2: Pembatalan ganda ditolak dan stok tidak naik dua kali

| | |
|---|---|
| **Tujuan** | Memastikan dua permintaan pembatalan bersamaan tidak mengembalikan stok dua kali |
| **Langkah** | 1. Buka pesanan yang sama di dua tab. 2. Tekan Batalkan pesanan di kedua tab hampir bersamaan. 3. Periksa stok produk |
| **Hasil diharapkan** | Hanya satu permintaan berhasil. Permintaan kedua ditolak dengan `409` dan stok hanya naik sekali |
| **Hasil nyata** | Tab kedua menampilkan pesan "Pesanan ini sudah dibatalkan" dan stok hanya naik sekali |
| **Mekanisme** | `updateMany` dengan syarat status lama pada klausa `WHERE`. Permintaan yang kalah mendapat `count = 0` lalu seluruh transaksinya dibatalkan |
| **Bukti** | `docs/person-c/screenshots/05-dialog-konfirmasi-pembatalan.png`, `07-stok-sesudah-pembatalan.png` |

### Skenario 3: Pembeli tidak dapat membuka pesanan milik pembeli lain

| | |
|---|---|
| **Tujuan** | Memastikan data pesanan tidak bocor antar pembeli |
| **Langkah** | 1. Login sebagai `budi@kantin.test`. 2. Buka `/orders/:id` dengan nomor pesanan milik `sari@kantin.test` |
| **Hasil diharapkan** | Dibalas `404 Not Found`, bukan `403`, agar keberadaan pesanan itu tidak terbaca dari kode respons |
| **Hasil nyata** | Halaman menampilkan "Pesanan tidak ditemukan" |
| **Bukti** | `docs/person-c/screenshots/11-pesanan-buyer-lain-404.png` |

### Pengujian Otomatis

Aturan transisi status diuji tanpa basis data:

```bash
cd server
npm run test:c
```

Sepuluh pemeriksaan, seluruhnya berjalan tanpa koneksi basis data karena
`orders.rules.js` sengaja tidak mengimpor apa pun.

---

## 9. Tangkapan Layar

Tangkapan layar aplikasi tersimpan di
[`docs/person-c/screenshots/`](docs/person-c/screenshots/).

| Berkas | Tampilan |
|---|---|
| `01-daftar-pesanan-admin.png` | Kelola Pesanan, tampilan admin |
| `02-filter-status-menunggu.png` | Filter status Menunggu |
| `03-detail-pesanan-menunggu.png` | Detail pesanan beserta tombol aksi |
| `04-stok-sebelum-pembatalan.png` | Stok produk sebelum pembatalan |
| `05-dialog-konfirmasi-pembatalan.png` | Dialog konfirmasi pembatalan |
| `06-pesanan-dibatalkan.png` | Pesanan berhasil dibatalkan |
| `07-stok-sesudah-pembatalan.png` | Stok produk sesudah pembatalan |
| `08-pesanan-dikonfirmasi.png` | Pesanan dikonfirmasi admin |
| `09-pesanan-selesai-tanpa-tombol.png` | Pesanan selesai, tombol aksi hilang |
| `10-riwayat-pembelian-buyer.png` | Riwayat Pembelian, tampilan pembeli |
| `11-pesanan-buyer-lain-404.png` | Pesanan milik pembeli lain dibalas 404 |

---

## 10. Pembagian Tugas

Rincian per anggota beserta daftar berkas yang dipegang ada di
**[`docs/team-division.md`](docs/team-division.md)**.

| Person | Lingkup | Dokumentasi |
|---|---|---|
| A — Razanah Aulia | Produk & Kategori | — |
| B — Muhammad Nadhif | Keranjang & Checkout | [`docs/person-b/`](docs/person-b/) |
| C — Ryan Adya Purwanto | Pesanan & Riwayat Pembelian | [`docs/person-c/`](docs/person-c/) |
| D — Arrumanta Ekna | Autentikasi & Dashboard | [`docs/person-d/`](docs/person-d/) |

---

## 11. Daftar Dokumentasi

| Berkas | Isi |
|---|---|
| [`docs/proposal.md`](docs/proposal.md) | Latar belakang, rumusan masalah, ruang lingkup |
| [`docs/erd.md`](docs/erd.md) | Diagram dan rancangan basis data |
| [`docs/business-process.md`](docs/business-process.md) | Alur kerja dan aturan bisnis |
| [`docs/api-contract.md`](docs/api-contract.md) | Kontrak seluruh endpoint |
| [`docs/team-division.md`](docs/team-division.md) | Pembagian tugas per anggota |
