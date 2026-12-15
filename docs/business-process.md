# Proses Bisnis — Kantin Kejujuran

Dokumen ini menjelaskan alur kerja sistem dan aturan bisnis yang ditegakkan di
backend. Rancangan tabelnya ada di [`erd.md`](erd.md), kontrak endpoint-nya di
[`api-contract.md`](api-contract.md).

---

## 1. Aktor

| Aktor | Peran di sistem |
|---|---|
| Pembeli | `BUYER`. Melihat katalog, memesan, melihat riwayat pembeliannya sendiri |
| Pengelola | `ADMIN`. Mengelola produk dan kategori, memeriksa dan menindaklanjuti pesanan |
| Sistem | Memotong dan mengembalikan stok, mencatat jejak perubahan status |

---

## 2. Alur Utama

```mermaid
flowchart TD
    A[Admin menambah kategori dan produk] --> B[Pembeli membuka katalog]
    B --> C[Pembeli menambah produk ke keranjang]
    C --> D[Pembeli checkout]
    D --> E[Stok dipotong, pesanan dibuat berstatus MENUNGGU]
    E --> F[Pembeli membayar mandiri di kotak kasir]
    F --> G{Admin mencocokkan uang dengan transaksi}
    G -->|Cocok| H[Pesanan DIKONFIRMASI]
    G -->|Tidak cocok atau dibatalkan| I[Pesanan DIBATALKAN, stok dikembalikan]
    H --> J[Pesanan SELESAI, dihitung sebagai omzet]
```

---

## 3. Proses 1: Pengelolaan Produk

**Pelaku:** Admin

1. Admin membuat kategori. Nama kategori wajib unik.
2. Admin membuat produk di bawah sebuah kategori, lengkap dengan harga dan stok.
3. Produk yang tidak dijual lagi **dinonaktifkan**, bukan dihapus, karena masih
   dirujuk oleh pesanan lama.
4. Kategori yang masih memiliki produk tidak dapat dihapus.

---

## 4. Proses 2: Belanja dan Checkout

**Pelaku:** Pembeli

1. Pembeli membuka katalog. Hanya produk aktif yang tampil.
2. Pembeli menambahkan produk ke keranjang. Jumlah dibatasi stok yang tersedia.
   Keranjang disimpan per akun dan bertahan saat halaman dimuat ulang.
3. Pembeli menekan checkout.
4. Backend memvalidasi ulang produk aktif dan stok terbaru langsung dari basis
   data, tidak mempercayai angka yang dikirim browser.
5. Subtotal dan total dihitung di server.
6. Seluruh langkah berikut dijalankan dalam **satu transaksi basis data**:
   - stok pada `products` dipotong, dengan syarat `stock >= quantity`
   - baris baru dibuat pada `orders` dengan status `MENUNGGU`
   - rincian barang disimpan pada `order_items`, termasuk salinan harga saat itu
   - baris pertama dicatat pada `activity_logs` dengan aksi `CHECKOUT`
7. Bila salah satu langkah gagal, seluruhnya dibatalkan. Stok tetap utuh dan
   tidak ada pesanan setengah jadi.
8. Pembeli melihat halaman hasil transaksi dan diminta membayar secara mandiri
   di kotak kasir.

> **Catatan penting.** Stok sudah berkurang sejak checkout, bukan saat pesanan
> dikonfirmasi, karena barang memang sudah diambil pembeli pada saat itu.

---

## 5. Proses 3: Siklus Status Pesanan

**Pelaku:** Admin dan pembeli

```mermaid
stateDiagram-v2
    [*] --> MENUNGGU : checkout
    MENUNGGU --> DIKONFIRMASI : admin, uang cocok
    MENUNGGU --> DIBATALKAN : admin atau pembeli
    DIKONFIRMASI --> SELESAI : admin
    DIKONFIRMASI --> DIBATALKAN : admin saja
    SELESAI --> [*]
    DIBATALKAN --> [*]
```

### Arti setiap status

| Status | Nilai di basis data | Arti |
|---|---|---|
| Menunggu | `PENDING` | Baru checkout. Stok sudah dipotong, uang diharapkan sudah masuk kotak |
| Dikonfirmasi | `CONFIRMED` | Admin sudah mencocokkan uang di kotak dengan transaksi yang tercatat |
| Selesai | `COMPLETED` | Transaksi dianggap tuntas. Hanya status ini yang dihitung sebagai omzet |
| Dibatalkan | `CANCELLED` | Pesanan batal. Stok dikembalikan otomatis |

### Percabangan keputusan

Percabangan berada pada status **Menunggu**. Setelah mencocokkan uang di kotak
dengan transaksi yang tercatat, admin memutuskan satu dari dua jalur:
mengkonfirmasi, atau membatalkan.

**Selesai** dan **Dibatalkan** adalah status akhir. Tidak ada transisi keluar
dari keduanya, oleh peran mana pun.

### Siapa boleh melakukan apa

| Aksi | Status asal yang diizinkan | Pelaku |
|---|---|---|
| Konfirmasi | Menunggu | Admin |
| Selesaikan | Dikonfirmasi | Admin |
| Batalkan | Menunggu, Dikonfirmasi | Admin |
| Batalkan | Menunggu | Pembeli, pesanannya sendiri |

Peran yang tidak tercantum pada suatu aksi berarti tidak berhak melakukannya.
Tabel ini bukan dokumentasi semata, melainkan dibaca langsung oleh program dari
`server/src/modules/orders/orders.rules.js`.

---

## 6. Aturan Bisnis yang Ditegakkan di Backend

### Aturan 1: Perpindahan status dibatasi tabel aturan

Seluruh aturan transisi status berada pada satu tabel di `orders.rules.js`.
Backend memvalidasi setiap permintaan dari tabel itu, dan tombol di frontend
juga dirender dari tabel yang sama melalui field `allowedActions` pada respons
detail pesanan.

Satu sumber kebenaran, sehingga aturan di server dan tampilan di layar tidak
mungkin berbeda.

### Aturan 2: Batas diperiksa dari data, bukan dari layar

Checkout menolak pembelian yang melebihi stok tersimpan di basis data, bukan
stok yang kebetulan terlihat di layar pembeli. Angka di layar bisa saja sudah
basi atau diubah dari browser.

Hal yang sama berlaku pada pembatasan "pesanan milik sendiri". Penyaringan
dilakukan di klausa `WHERE` saat query, bukan setelah data diambil, sehingga
pesanan milik orang lain tidak pernah keluar dari basis data.

### Aturan 3: Perubahan ganda dicegah

Perubahan status menggunakan `updateMany` dengan syarat status lama ikut
disertakan pada klausa `WHERE`. Bila dua permintaan datang bersamaan, hanya satu
yang menemukan baris yang cocok. Yang kalah menerima kode `409 Conflict` dan
seluruh transaksinya dibatalkan.

Tanpa aturan ini, pembatalan ganda akan mengembalikan stok dua kali.

### Aturan 4: Stok dikembalikan hanya dari status yang memang sudah memotong stok

Pembatalan mengembalikan stok hanya bila status asalnya `MENUNGGU` atau
`DIKONFIRMASI`, yaitu status yang stoknya sudah dipotong sejak checkout.

Pengembalian menggunakan operasi `increment`, sehingga penjumlahan dilakukan
oleh basis data secara atomik dan tidak hilang saat terjadi permintaan bersamaan.

### Aturan 5: Keberadaan data milik orang lain tidak dibocorkan

Pembeli yang mengakses pesanan milik pembeli lain menerima `404 Not Found`,
bukan `403 Forbidden`. Dengan begitu, pesanan milik orang lain dan pesanan yang
memang tidak ada tidak dapat dibedakan dari luar.

---

## 7. Transaksi Basis Data

Tiga proses berikut dibungkus `prisma.$transaction`:

| Proses | Yang berubah di dalam satu transaksi |
|---|---|
| Checkout | potong stok, buat `orders`, buat `order_items`, catat `activity_logs` |
| Ubah status | ubah `orders.status`, catat `activity_logs` |
| Pembatalan | ubah `orders.status`, kembalikan stok tiap item, catat `activity_logs` |

Bila satu langkah gagal, seluruh perubahan dibatalkan. Basis data tidak pernah
berada dalam keadaan setengah jadi.

---

## 8. Jejak Audit

Setiap perubahan status mencatat satu baris pada `activity_logs` berisi nomor
pesanan, pelaku, nama aksi, status lama, status baru, dan waktu.

Baris pertama setiap pesanan selalu `CHECKOUT`, dan pada baris itu status lama
dikosongkan karena pesanan belum punya status sebelumnya.

Inilah yang menjawab pertanyaan utama kantin kejujuran: bukan hanya pesanan ini
sekarang berstatus apa, melainkan siapa yang mengubahnya dan kapan.
