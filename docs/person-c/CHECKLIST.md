# Checklist Person C - Order Management & Purchase History

Centang (`[x]`) hanya jika sudah diuji, bukan sekadar ditulis.
Kode bukti (C1 sampai C7) merujuk ke `BUKTI-UJI.md` di folder yang sama.

## Kesepakatan tim

- [ ] Tabel transisi status disetujui kelompok (lihat README.md bagian "Aturan transisi status")
- [x] Disepakati: admin boleh membatalkan pesanan CONFIRMED
- [ ] Disepakati: buyer hanya boleh membatalkan saat PENDING
- [x] Nama filter tanggal (`from`, `to`) sama dengan dashboard Person D
- [x] Person B memastikan stok dikurangi saat checkout (dasar aturan pengembalian stok) - diverifikasi di `checkout.logic.js`
- [x] Person B menulis baris `activity_logs` action CHECKOUT saat pesanan dibuat - diverifikasi

## Backend

- [x] `GET /api/orders/statuses`
- [x] `GET /api/orders` dengan search, status, tanggal, sort, pagination
- [x] Buyer hanya menerima pesanan miliknya (disaring di WHERE) - bukti: C5
- [x] Validasi filter, nilai tidak dikenal dibalas 400 dengan `errors` per field
- [x] `GET /api/orders/:id` berisi item, total, status, riwayat log
- [x] Pesanan orang lain dibalas 404, bukan 403
- [x] `PATCH /api/orders/:id/status` dengan aturan transisi
- [x] `POST /api/orders/:id/cancel` dengan pengembalian stok dalam `$transaction`
- [x] Pembatalan ganda dicegah lewat `updateMany` bersyarat status lama
- [x] `activity_logs` ditulis di transaksi yang sama dengan perubahan status
- [x] Aturan status terpusat di satu file (`orders.rules.js`)

## Frontend

- [x] Halaman Riwayat Pembelian buyer (`/orders`)
- [x] Halaman Kelola Pesanan admin (`/admin/orders`) dengan pencarian & pengurutan
- [x] Halaman Detail Pesanan (`/orders/:id`): item, harga, subtotal, total, tanggal
- [x] Tombol aksi mengikuti `allowedActions` dari backend
- [x] Tombol batal memakai konfirmasi dan menyebut stok akan dikembalikan
- [x] Riwayat status ditampilkan beserta pelaku dan waktunya
- [x] Lencana status memakai label yang sama dengan dashboard (`statusInfo.js`)
- [x] Keadaan memuat / kosong / error di semua halaman C
- [x] Dropdown status diambil dari API, bukan ditulis ulang di frontend
- [ ] Dicek di lebar layar ponsel

## Pengujian

- [x] `npm run test:c` lulus (10 pemeriksaan aturan status, tanpa database)
- [x] Transisi valid: PENDING ke CONFIRMED, CONFIRMED ke COMPLETED - bukti: C3
- [ ] Transisi tidak valid ditolak 409: PENDING langsung ke COMPLETED
- [ ] Buyer mencoba `PATCH /status` ditolak 403
- [x] Buyer membuka pesanan buyer lain ditolak 404 - bukti: C6
- [x] Pembatalan mengembalikan stok, dicek angka stok sebelum dan sesudah - bukti: C2 (Teh Kotak 20 ke 21)
- [x] Pesanan COMPLETED tidak bisa dibatalkan (409) - bukti: C4
- [x] Pembatalan kedua pada pesanan yang sama ditolak 409, stok tidak naik dua kali - bukti: C7
- [ ] Order CANCELLED tidak menambah omzet di dashboard (bareng Person D, kasus D6)
- [x] Riwayat status konsisten dengan status akhir pesanan - bukti: C2, C3
- [x] Tangkapan layar di `docs/person-c/screenshots/` - 11 berkas

## Belum dikerjakan

- [ ] `seedOrders()` di `server/prisma/seed.js` masih TODO. Untuk sekarang data demo
      sudah dibuat oleh `npm run seed:demo-d` milik Person D, jadi belum mendesak.
      Perlu dibicarakan dengan Person B siapa yang mengisi, karena file itu bersama.
- [ ] Uji lewat HTTP (`scripts/uji-person-c.mjs` baru menguji aturan status, belum
      memanggil API) menunggu database dan checkout Person B siap.
