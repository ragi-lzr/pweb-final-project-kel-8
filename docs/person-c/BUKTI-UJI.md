# Bukti Uji Person C - Pesanan & Riwayat Pembelian

Diuji 13 Desember 2026 pada aplikasi yang berjalan di localhost, database Neon,
memakai data hasil seed ditambah pesanan nyata hasil checkout anggota tim
(pesanan #31 sampai #34 dibuat lewat alur belanja biasa, bukan disisipkan ke database).

Tangkapan layar ada di `docs/person-c/screenshots/`.

---

## C1. Daftar pesanan, pencarian, filter, pengurutan, pagination

Admin membuka Kelola Pesanan, lalu menyaring status ke Menunggu.

![Daftar pesanan admin](screenshots/01-daftar-pesanan-admin.png)

Setelah filter status diterapkan, hanya pesanan Menunggu yang tersisa, dan
penomoran halaman ikut dihitung ulang.

![Filter status Menunggu](screenshots/02-filter-status-menunggu.png)

**Hasil:** sesuai harapan.

---

## C2. Pembatalan mengembalikan stok (positive case)

Pesanan **#34** milik nadip, berisi **1 Teh Kotak** seharga Rp 5.000, status Menunggu.

![Detail pesanan Menunggu](screenshots/03-detail-pesanan-menunggu.png)

Stok Teh Kotak sebelum pembatalan: **20**.

![Stok sebelum pembatalan](screenshots/04-stok-sebelum-pembatalan.png)

Tombol Batalkan meminta konfirmasi lebih dulu dan menyebutkan akibatnya.

![Dialog konfirmasi pembatalan](screenshots/05-dialog-konfirmasi-pembatalan.png)

Setelah dibatalkan, status berubah menjadi Dibatalkan, kedua tombol aksi hilang
sendiri, dan riwayat bertambah satu baris "Menunggu ke Dibatalkan oleh Admin Kantin".

![Pesanan dibatalkan](screenshots/06-pesanan-dibatalkan.png)

Stok Teh Kotak sesudah pembatalan: **21**.

![Stok sesudah pembatalan](screenshots/07-stok-sesudah-pembatalan.png)

**Hasil:** stok naik tepat 1, sama dengan jumlah barang pada pesanan. Perubahan
status, pengembalian stok, dan pencatatan log terjadi dalam satu `prisma.$transaction`.

---

## C3. Transisi status yang sah

Pesanan **#33** milik nadip, berisi 1 Roti Coklat.

Menunggu ke Dikonfirmasi. Perhatikan tombolnya berubah sendiri: "Konfirmasi pesanan"
digantikan "Selesaikan pesanan", karena daftar aksi dihitung ulang dari status
pesanan di backend (`allowedActions`), bukan ditentukan di frontend.

![Pesanan dikonfirmasi](screenshots/08-pesanan-dikonfirmasi.png)

Dikonfirmasi ke Selesai. Riwayat status menjadi tiga baris dan konsisten dengan
status akhir.

![Pesanan selesai](screenshots/09-pesanan-selesai-tanpa-tombol.png)

**Hasil:** sesuai tabel transisi di `orders.rules.js`.

---

## C4. Pesanan Selesai tidak bisa dibatalkan (negative case)

Pada pesanan #33 yang sudah Selesai, **tidak ada satu pun tombol aksi** yang
ditampilkan, karena `allowedActions` dari backend kosong untuk status itu.
Lihat tangkapan layar C3 yang kedua.

Aturan ini juga dijaga di backend, bukan hanya di tampilan. Permintaan pembatalan
pada pesanan Selesai dibalas **409** dengan pesan "Pesanan berstatus COMPLETED
tidak bisa dibatalkan". Lihat `npm run test:c`, pemeriksaan "pesanan COMPLETED
tidak bisa dibatalkan siapa pun".

**Hasil:** sesuai harapan.

---

## C5. Buyer hanya melihat pesanannya sendiri

Login sebagai `budi@kantin.test`, halaman Riwayat Pembelian hanya memuat pesanan
Budi. Pesanan nadip (#31 sampai #34) dan pesanan Sari Wulandari tidak muncul.
Penyaringan dilakukan pada kondisi WHERE query, bukan disembunyikan di frontend.

![Riwayat pembelian buyer](screenshots/10-riwayat-pembelian-buyer.png)

**Hasil:** sesuai harapan.

---

## C6. Buyer membuka pesanan milik buyer lain (negative case)

Masih sebagai Budi, alamat `/orders/16` diketik langsung di address bar.
Pesanan #16 milik Sari Wulandari.

![Pesanan milik buyer lain](screenshots/11-pesanan-buyer-lain-404.png)

**Hasil:** dibalas "Pesanan tidak ditemukan" (HTTP 404, bukan 403). Kode 404
dipilih supaya keberadaan pesanan milik orang lain tidak bisa ditebak dari
kode respons.

---

## C7. Pembatalan ganda ditolak dan stok tidak naik dua kali

Diuji 9 Desember 2026: satu pesanan dibuka di dua tab, lalu dibatalkan dari
keduanya. Tab kedua ditolak dengan pesan "Pesanan ini sudah dibatalkan", dan
stok kedua produk hanya naik satu kali (Air Mineral 48 ke 49, Buku Tulis 37 ke 38).

Pengamanannya ada di `orders.service.js`: perubahan status dikerjakan dengan
`updateMany` yang WHERE-nya memuat status lama, sehingga hanya satu permintaan
yang mendapat `count` 1 dan yang kalah dibalas 409.

**Catatan jujur:** tangkapan layar uji ini belum diperbarui. Yang lama diambil
sebelum tema baru dan sebelum perbaikan agar halaman memuat ulang saat ditolak
409, jadi tidak lagi mencerminkan perilaku sekarang.

---

## Uji otomatis

`cd server && npm run test:c` menjalankan 10 pemeriksaan tabel transisi status
tanpa memerlukan database, antara lain:

- CONFIRM hanya dari PENDING dan hanya oleh admin
- PENDING tidak bisa langsung menjadi COMPLETED
- pesanan COMPLETED dan CANCELLED tidak bisa dibatalkan
- setiap status yang boleh dibatalkan pasti mengembalikan stok
