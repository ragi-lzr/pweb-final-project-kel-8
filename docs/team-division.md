# Pembagian Tugas — Kelompok A8

Mata Kuliah Pemrograman Web (ET234305), Final Project **Kantin Kejujuran**.

---

## 1. Anggota

| Nama | NRP | Peran | Akun GitHub |
|---|---|---|---|
| Razanah Aulia | 502725127 | Person A — Produk & Kategori | `ragi-lzr` |
| Muhammad Nadhif | 5027251084 | Person B — Keranjang & Checkout | `nadiippp` |
| Ryan Adya Purwanto | 5027231046 | Person C — Pesanan & Riwayat Pembelian | `ryanadya` |
| Arrumanta Ekna | 502725044 | Person D — Autentikasi & Dashboard | `marceline-e` |

---

## 2. Ringkasan Tanggung Jawab

| Person | Modul backend | Tabel yang dikelola |
|---|---|---|
| A | `products`, `categories` | `products`, `categories` |
| B | `checkout` | `order_items`, struktur `orders` |
| C | `orders` | `activity_logs`, aturan status pada `orders` |
| D | `auth`, `dashboard` | `users` |

---

## 3. Person A — Produk & Kategori

**Razanah Aulia**

### Lingkup
CRUD kategori dan produk, katalog publik dengan pencarian, filter kategori,
pengurutan, dan pagination, serta pengelolaan stok awal.

### Backend
```
server/src/modules/products/
server/src/modules/categories/
```

### Frontend
```
client/src/pages/catalog/          katalog dan detail produk untuk pembeli
client/src/pages/admin/products/   kelola produk
client/src/pages/admin/categories/ kelola kategori
```

### Aturan bisnis yang dipegang
- Nama kategori wajib unik
- Kategori yang masih memiliki produk tidak dapat dihapus
- Produk tidak dihapus melainkan dinonaktifkan lewat `isActive`
- Nilai `sortBy` dibatasi daftar kolom yang diizinkan

---

## 4. Person B — Keranjang & Checkout

**Muhammad Nadhif**

### Lingkup
Keranjang belanja per akun, proses checkout, perhitungan total di server, dan
pemotongan stok di dalam transaksi basis data.

### Backend
```
server/src/modules/checkout/
```

### Frontend
```
client/src/context/CartContext.jsx
client/src/components/cart/
client/src/pages/cart/
```

### Aturan bisnis yang dipegang
- Keranjang disimpan per akun pada `localStorage` dengan kunci `kantin_cart_<userId>`
- Harga dan total dihitung di server, nilai dari browser diabaikan
- Stok divalidasi dari basis data, bukan dari angka yang terlihat di layar
- Checkout dibungkus satu transaksi: potong stok, buat `orders`, buat
  `order_items`, catat `activity_logs`
- Pencegahan stok berkurang dua kali: tombol dikunci saat proses, header
  `Idempotency-Key`, dan pemotongan stok bersyarat di basis data
- Harga disalin ke `order_items.price` sebagai snapshot saat transaksi

### Dokumentasi
[`person-b/README.md`](person-b/README.md), [`person-b/CHECKLIST.md`](person-b/CHECKLIST.md)

---

## 5. Person C — Pesanan & Riwayat Pembelian

**Ryan Adya Purwanto**

### Lingkup
Siklus status pesanan setelah checkout, daftar pesanan untuk admin, riwayat
pembelian untuk pembeli, detail pesanan beserta jejak perubahan status, serta
pembatalan dengan pengembalian stok.

### Backend
```
server/src/modules/orders/orders.rules.js       tabel aturan status, tanpa import
server/src/modules/orders/orders.service.js     query, validasi, transaksi
server/src/modules/orders/orders.controller.js  jembatan request ke service
server/src/modules/orders/orders.routes.js      lima endpoint
server/scripts/uji-person-c.mjs                 pengujian aturan tanpa basis data
```

### Frontend
```
client/src/components/orders/OrderListView.jsx       tabel, dipakai dua halaman
client/src/components/orders/StatusBadge.jsx         label warna status
client/src/components/Pagination.jsx                 tombol halaman
client/src/pages/orders/OrderHistoryPage.jsx         /orders
client/src/pages/orders/OrderDetailPage.jsx          /orders/:id
client/src/pages/admin/orders/AdminOrderListPage.jsx /admin/orders
```

### Aturan bisnis yang dipegang
- Seluruh aturan transisi status berada pada satu tabel di `orders.rules.js`,
  dibaca backend maupun frontend lewat `allowedActions`
- Pembeli hanya melihat pesanannya sendiri, disaring pada klausa `WHERE`
- Pesanan milik pembeli lain dibalas `404`, bukan `403`
- Perubahan status memakai `updateMany` dengan syarat status lama, bentrok
  dibalas `409`
- Pembatalan mengembalikan stok dengan `increment`, hanya dari status yang
  memang sudah memotong stok
- Setiap perubahan status mencatat satu baris pada `activity_logs`

### Dokumentasi
[`person-c/README.md`](person-c/README.md),
[`person-c/CHECKLIST.md`](person-c/CHECKLIST.md),
[`person-c/BUKTI-UJI.md`](person-c/BUKTI-UJI.md)

---

## 6. Person D — Autentikasi & Dashboard

**Arrumanta Ekna**

### Lingkup
Registrasi, login, middleware autentikasi dan otorisasi, serta dashboard
ringkasan penjualan.

### Backend
```
server/src/modules/auth/
server/src/modules/dashboard/
server/src/middleware/auth.js
server/src/lib/http.js
```

### Frontend
```
client/src/pages/auth/
client/src/pages/admin/dashboard/
```

### Aturan bisnis yang dipegang
- Kata sandi disimpan sebagai hash, bukan teks asli
- Token JWT ditandatangani server, berisi id dan peran pengguna
- `authenticate` menolak token rusak atau kedaluwarsa dengan `401`
- `authorize` menolak peran yang tidak berhak dengan `403`
- Hanya pesanan berstatus `COMPLETED` dihitung sebagai omzet

### Dokumentasi
[`person-d/README.md`](person-d/README.md), [`person-d/CHECKLIST.md`](person-d/CHECKLIST.md)

---

## 7. File Bersama

File berikut dipakai lintas modul. Perubahan di sini wajib melalui Pull Request
yang ditinjau anggota lain, karena menyentuh pekerjaan semua orang.

| File | Keterangan |
|---|---|
| `server/prisma/schema.prisma` | Skema basis data |
| `server/src/routes/index.js` | Pendaftaran seluruh rute |
| `server/src/lib/http.js` | `HttpError`, pagination, bentuk respons |
| `server/src/middleware/auth.js` | `authenticate`, `authorize` |
| `client/src/index.css` | Token warna tema |
| `client/src/App.jsx` | Definisi routing |

---

## 8. Titik Serah Terima Antar Anggota

| Dari | Ke | Titik temu |
|---|---|---|
| A | B | Katalog dan detail produk menyediakan tombol tambah ke keranjang |
| B | C | Checkout menghasilkan `orders` berstatus `PENDING` dan baris `CHECKOUT` pada `activity_logs`. Halaman hasil checkout menaut ke `/orders/:id` dan `/orders` |
| C | D | Dashboard menghitung omzet hanya dari pesanan berstatus `COMPLETED` |
| D | semua | `authenticate` dan `authorize` dipakai seluruh modul |
