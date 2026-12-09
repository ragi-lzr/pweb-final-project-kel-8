# Dokumentasi Person C - Pesanan & Riwayat Pembelian

## Endpoint

Semua endpoint di bawah `/api/orders`. Kecuali `/statuses`, semuanya butuh login
(`Authorization: Bearer <token>`). Kode **401** berarti belum login, **403** sudah
login tetapi role tidak berhak, **409** status pesanan tidak memungkinkan aksi itu.

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/api/orders/statuses` | publik | daftar status untuk dropdown: `["PENDING","CONFIRMED","COMPLETED","CANCELLED"]` |
| GET | `/api/orders` | login | daftar pesanan. Admin melihat semua, buyer hanya miliknya |
| GET | `/api/orders/:id` | login | detail pesanan + item + riwayat status |
| PATCH | `/api/orders/:id/status` | ADMIN | body `{ "status": "CONFIRMED" }` atau `{ "status": "COMPLETED" }` |
| POST | `/api/orders/:id/cancel` | login | batalkan pesanan, stok dikembalikan |

### Filter daftar pesanan

`GET /api/orders?search=&status=&from=&to=&sortBy=&order=&page=&limit=`

| Parameter | Nilai | Default |
|---|---|---|
| `search` | nomor pesanan, nama atau email pembeli, nama produk di dalam pesanan | kosong |
| `status` | salah satu dari 4 status | semua |
| `from`, `to` | `YYYY-MM-DD`, inklusif (`to` sampai pukul 23:59:59) | semua tanggal |
| `sortBy` | `createdAt`, `totalAmount`, `status`, `id` | `createdAt` |
| `order` | `asc`, `desc` | `desc` |
| `page`, `limit` | `limit` maksimum 100 | 1, 10 |

Nilai yang tidak dikenal dibalas **400** beserta daftar `errors` per field, bukan
diabaikan diam-diam. Nama `from` dan `to` serta cara membaca tanggalnya dibuat
sama dengan filter dashboard Person D.

Respons daftar berbentuk `{ data, meta: { page, limit, total, totalPages } }`.

## Aturan transisi status

Semua aturan ditulis di satu file saja, `server/src/modules/orders/orders.rules.js`.
Backend memakainya untuk memutuskan, dan field `allowedActions` pada detail pesanan
memakainya untuk menentukan tombol apa yang boleh muncul di frontend. Jadi tidak
ada aturan yang ditulis dua kali.

| Dari | Ke | Siapa | Stok |
|---|---|---|---|
| PENDING | CONFIRMED | Admin | tetap |
| CONFIRMED | COMPLETED | Admin | tetap |
| PENDING | CANCELLED | Buyer (pesanan sendiri) atau Admin | dikembalikan |
| CONFIRMED | CANCELLED | Admin saja | dikembalikan |
| COMPLETED atau CANCELLED | apa pun | tidak boleh | tidak ada perubahan |

**Belum disepakati tim.** Dua baris berikut adalah usulan Person C dan perlu
dikonfirmasi saat rapat kelompok:

1. Admin boleh membatalkan pesanan yang sudah CONFIRMED.
2. Buyer hanya boleh membatalkan selama status masih PENDING.

Kalau kelompok memutuskan lain, yang diubah cukup tabel `STATUS_ACTIONS` di
`orders.rules.js`. Backend dan tombol di frontend otomatis ikut.

## Pengembalian stok

Stok dikurangi oleh Person B saat checkout, jadi pesanan berstatus PENDING sudah
memotong stok. Karena itu pembatalan mengembalikan stok sebanyak `quantity` tiap
item. Status yang dianggap sudah memotong stok didaftar di `STOCK_DEDUCTED_STATUSES`.

## Mencegah pembatalan dan pemrosesan ganda

Dua klik tombol yang hampir bersamaan bisa membuat stok dikembalikan dua kali kalau
status hanya dicek lalu diubah. Pengamanannya ada dua lapis dan keduanya di dalam
satu `prisma.$transaction`:

1. Status pesanan dibaca dulu, lalu dicocokkan dengan tabel aturan di atas.
2. Perubahan dikerjakan dengan `updateMany` yang WHERE-nya menyertakan status lama.
   Kalau ada permintaan lain yang lebih dulu mengubah status, `count` bernilai 0,
   transaksi dibatalkan, dan server membalas **409**. Dengan begitu hanya satu
   permintaan yang berhasil, dan stok tidak pernah kembali dua kali.

Perubahan status, pengembalian stok, dan pencatatan `activity_logs` berada dalam
transaksi yang sama, jadi ketiganya berhasil semua atau gagal semua.

## Riwayat perubahan status

Setiap perubahan status menulis satu baris `activity_logs`: `action`
(CHECKOUT, CONFIRM, COMPLETE, CANCEL), `oldStatus`, `newStatus`, `actorId`, dan waktu.
Baris CHECKOUT ditulis oleh Person B saat pesanan dibuat. Riwayat ini ditampilkan
di halaman detail pesanan, diurutkan dari yang paling lama.

## Catatan keamanan

Pembatasan "buyer hanya melihat pesanan sendiri" dikerjakan di WHERE query, bukan
dengan menyembunyikan tombol. Pesanan milik orang lain dibalas **404**, bukan 403,
supaya keberadaan pesanan orang lain tidak bisa ditebak dari kode respons.

## Halaman frontend

| Halaman | Route | Akses |
|---|---|---|
| Riwayat Pembelian | `/orders` | BUYER |
| Detail Pesanan | `/orders/:id` | BUYER (miliknya) & ADMIN |
| Kelola Pesanan | `/admin/orders` | ADMIN |

Dua halaman daftar memakai komponen yang sama,
`client/src/components/orders/OrderListView.jsx`, karena isi tabelnya identik.
Pembedanya hanya props: `showBuyer`, `showSearch`, `showSort`.

Komponen `client/src/components/Pagination.jsx` dibuat umum untuk respons
`{ data, meta }`, jadi Person A dan Person B boleh memakainya juga.

## Cara menguji

Aturan transisi status diuji tanpa database maupun server:

```
cd server
npm run test:c
```

Skrip `scripts/uji-person-c.mjs` memeriksa 10 hal, antara lain pesanan COMPLETED
tidak bisa dibatalkan, pesanan CANCELLED tidak bisa dibatalkan lagi, PENDING tidak
bisa langsung menjadi COMPLETED, dan setiap status yang boleh dibatalkan pasti
mengembalikan stok.

Pengujian yang masih perlu database dan checkout Person B dicatat di `CHECKLIST.md`.
