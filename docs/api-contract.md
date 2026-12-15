# Kontrak API — Kantin Kejujuran

Dokumen acuan seluruh endpoint backend. Rancangan tabel ada di
[`erd.md`](erd.md), aturan bisnisnya di [`business-process.md`](business-process.md).

---

## 1. Konvensi Umum

### Base URL

```
http://localhost:5000/api
```

Seluruh rute dipasang di `server/src/routes/index.js`.

### Autentikasi

Endpoint yang memerlukan login membaca token dari header:

```
Authorization: Bearer <token>
```

Token diperoleh dari `POST /api/auth/login` atau `POST /api/auth/register`.
Setelah diverifikasi, backend mengisi `req.user` berisi `{ id, role }`.

### Format respons daftar

Seluruh endpoint yang mengembalikan daftar berpagination memakai bentuk sama:

```json
{
  "data": [ ... ],
  "meta": { "page": 1, "limit": 10, "total": 23, "totalPages": 3 }
}
```

### Format respons error

```json
{
  "message": "Filter pesanan tidak valid",
  "errors": [
    { "field": "from", "message": "Tanggal awal tidak valid (format YYYY-MM-DD)" }
  ]
}
```

Field `errors` hanya muncul pada kesalahan validasi. Nilai filter yang tidak
dikenal dibalas `400`, tidak diabaikan diam-diam.

### Pagination

| Parameter | Default | Batas |
|---|---|---|
| `page` | 1 | minimal 1 |
| `limit` | 10 | 1 sampai 100 |

### Kode status yang dipakai

| Kode | Arti |
|---|---|
| `200` | Berhasil |
| `201` | Berhasil dan membuat data baru |
| `400` | Input tidak valid |
| `401` | Belum login, token rusak, atau kedaluwarsa |
| `403` | Sudah login tetapi tidak berhak |
| `404` | Tidak ditemukan, atau bukan milik pemanggil |
| `409` | Bentrok dengan keadaan data saat ini |
| `500` | Kesalahan server |

---

## 2. Ringkasan Seluruh Endpoint

| Method | Path | Akses | Pemilik |
|---|---|---|---|
| `POST` | `/auth/register` | publik | Person D |
| `POST` | `/auth/login` | publik | Person D |
| `GET` | `/auth/me` | login | Person D |
| `GET` | `/categories` | publik | Person A |
| `POST` | `/categories` | admin | Person A |
| `PUT` | `/categories/:id` | admin | Person A |
| `DELETE` | `/categories/:id` | admin | Person A |
| `GET` | `/products` | publik | Person A |
| `GET` | `/products/:id` | publik | Person A |
| `POST` | `/products` | admin | Person A |
| `PUT` | `/products/:id` | admin | Person A |
| `DELETE` | `/products/:id` | admin | Person A |
| `POST` | `/checkout` | buyer | Person B |
| `GET` | `/orders/statuses` | publik | Person C |
| `GET` | `/orders` | login | Person C |
| `GET` | `/orders/:id` | login | Person C |
| `PATCH` | `/orders/:id/status` | admin | Person C |
| `POST` | `/orders/:id/cancel` | login | Person C |
| `GET` | `/dashboard/summary` | admin | Person D |
| `GET` | `/dashboard/status-distribution` | admin | Person D |
| `GET` | `/dashboard/top-products` | admin | Person D |
| `GET` | `/dashboard/sales` | admin | Person D |
| `GET` | `/dashboard/by-category` | admin | Person D |

---

## 3. Autentikasi

### `POST /auth/register`

Request:

```json
{ "name": "Budi Santoso", "email": "budi@kantin.test", "password": "rahasia123" }
```

Respons `201`: `{ "user": { ... }, "token": "..." }`

Kesalahan: `400` data tidak valid, termasuk email yang sudah terpakai.

### `POST /auth/login`

Request:

```json
{ "email": "budi@kantin.test", "password": "rahasia123" }
```

Respons `200`: `{ "user": { ... }, "token": "..." }`

Kesalahan: `400` data tidak valid, `401` kredensial salah.

### `GET /auth/me`

Memerlukan token. Mengembalikan data pengguna yang sedang login.

---

## 4. Kategori

### `GET /categories`

Publik. Mengembalikan daftar kategori beserta jumlah produk di dalamnya.

### `POST /categories` — admin

```json
{ "name": "Minuman", "description": "Minuman kemasan" }
```

Kesalahan: `400` nama kosong atau sudah dipakai, `401`, `403`.

### `PUT /categories/:id` — admin

Memperbarui nama atau deskripsi.

### `DELETE /categories/:id` — admin

Kesalahan: `409` bila kategori masih memiliki produk.

---

## 5. Produk

### `GET /products`

Publik. Hanya produk aktif yang dikembalikan.

| Parameter | Keterangan |
|---|---|
| `search` | Cocokkan nama atau deskripsi, tidak membedakan huruf besar kecil |
| `categoryId` | Saring menurut kategori |
| `sortBy` | `name`, `price`, `createdAt`, `stock` |
| `order` | `asc` atau `desc` |
| `page`, `limit` | Pagination |

Nilai `sortBy` di luar daftar tidak diteruskan ke basis data, melainkan
dikembalikan ke nilai bawaan `createdAt`.

### `GET /products/:id`

Publik. Detail satu produk.

### `POST /products` — admin

```json
{ "categoryId": 1, "name": "Teh Kotak", "description": "...", "price": 5000, "stock": 20 }
```

Harga disimpan sebagai bilangan bulat rupiah.

### `PUT /products/:id` — admin

### `DELETE /products/:id` — admin

Produk yang pernah dipesan tidak dapat dihapus karena masih dirujuk
`order_items`. Gunakan penonaktifan lewat `isActive`.

---

## 6. Checkout

### `POST /checkout` — buyer

Header opsional: `Idempotency-Key: <string unik>`

Request:

```json
{ "items": [ { "productId": 1, "quantity": 2 }, { "productId": 3, "quantity": 1 } ] }
```

Aturan:

- `items` wajib array tidak kosong
- `productId` dan `quantity` wajib bilangan bulat minimal 1
- `productId` yang muncul lebih dari sekali digabung kuantitasnya
- Harga yang dikirim client diabaikan. Seluruh perhitungan dilakukan di server
  berdasarkan harga terbaru di basis data

Respons `201`: data pesanan yang baru dibuat, berstatus `PENDING`.

Kesalahan: `400` input tidak valid, `401`, `403` bukan buyer, `409` stok tidak
mencukupi.

---

## 7. Pesanan

### `GET /orders/statuses`

Publik, tanpa token. Mengembalikan daftar status untuk mengisi dropdown:

```json
["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"]
```

Diambil dari backend supaya selalu sama dengan enum di basis data.

### `GET /orders`

Memerlukan token. Admin melihat seluruh pesanan, pembeli hanya pesanan miliknya.
Pembatasan dilakukan pada klausa `WHERE`, bukan setelah data diambil.

| Parameter | Keterangan |
|---|---|
| `search` | Nomor pesanan, nama atau surel pembeli, atau nama produk di dalam pesanan |
| `status` | Salah satu dari empat status |
| `from`, `to` | Rentang tanggal, format `YYYY-MM-DD`, keduanya inklusif |
| `sortBy` | `createdAt`, `totalAmount`, `status`, `id` |
| `order` | `asc` atau `desc` |
| `page`, `limit` | Pagination |

Respons `200`:

```json
{
  "data": [
    {
      "id": 34,
      "status": "PENDING",
      "totalAmount": 5000,
      "createdAt": "2026-12-13T19:31:00.000Z",
      "buyer": { "id": 7, "name": "nadip", "email": "nadhifbelajar@gmail.com" },
      "itemCount": 1,
      "totalQuantity": 1,
      "productNames": ["Teh Kotak"]
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 23, "totalPages": 3 }
}
```

Kesalahan: `400` nilai filter tidak valid, dengan pesan per field. `401`.

### `GET /orders/:id`

Memerlukan token. Mengembalikan detail pesanan, rincian barang, riwayat status,
dan daftar aksi yang boleh dilakukan pemanggil saat ini.

```json
{
  "id": 34,
  "status": "PENDING",
  "totalAmount": 5000,
  "buyer": { "id": 7, "name": "nadip", "email": "..." },
  "items": [
    { "id": 1, "quantity": 1, "price": 5000, "subtotal": 5000,
      "product": { "id": 5, "name": "Teh Kotak" } }
  ],
  "logs": [
    { "id": 1, "action": "CHECKOUT", "oldStatus": null, "newStatus": "PENDING",
      "createdAt": "...", "actor": { "id": 7, "name": "nadip", "role": "BUYER" } }
  ],
  "allowedActions": ["CONFIRM", "CANCEL"]
}
```

`allowedActions` dihitung di server dari tabel aturan, lalu dipakai frontend
untuk merender tombol. Backend tetap memeriksa ulang aturannya sendiri saat aksi
dijalankan.

Kesalahan: `400` id bukan bilangan bulat positif, `401`, `404`.

> Pesanan milik pembeli lain dibalas `404`, bukan `403`, agar keberadaannya
> tidak terbaca dari kode respons.

### `PATCH /orders/:id/status` — admin

```json
{ "status": "CONFIRMED" }
```

Nilai yang diterima hanya `CONFIRMED` dan `COMPLETED`. Pembatalan memiliki
endpoint tersendiri karena harus mengembalikan stok.

| Aksi | Status asal yang diizinkan |
|---|---|
| ke `CONFIRMED` | `PENDING` |
| ke `COMPLETED` | `CONFIRMED` |

Respons `200`: detail pesanan terbaru, sama bentuknya dengan `GET /orders/:id`.

Kesalahan: `400` status tujuan di luar dua nilai itu, `401`, `403` bukan admin,
`404`, `409` status sekarang tidak mengizinkan perpindahan, atau status baru saja
diubah permintaan lain.

### `POST /orders/:id/cancel`

Memerlukan token. Admin boleh membatalkan pesanan mana pun berstatus `PENDING`
atau `CONFIRMED`. Pembeli hanya boleh membatalkan pesanannya sendiri yang masih
`PENDING`.

Dalam satu transaksi basis data: status diubah, stok tiap item dikembalikan
dengan operasi `increment`, dan satu baris dicatat pada `activity_logs`.

Respons `200`: detail pesanan terbaru.

Kesalahan: `400`, `401`, `403` peran tidak berhak membatalkan sama sekali,
`404` pesanan tidak ada atau bukan miliknya, `409` status tidak mengizinkan
pembatalan atau pesanan sudah dibatalkan.

---

## 8. Dashboard

Seluruh endpoint di bawah ini khusus admin.

| Endpoint | Isi |
|---|---|
| `GET /dashboard/summary` | Ringkasan omzet dan jumlah transaksi |
| `GET /dashboard/status-distribution` | Jumlah pesanan per status |
| `GET /dashboard/top-products` | Produk terlaris |
| `GET /dashboard/sales` | Penjualan menurut waktu |
| `GET /dashboard/by-category` | Penjualan menurut kategori |

Hanya pesanan berstatus `COMPLETED` yang dihitung sebagai omzet.
