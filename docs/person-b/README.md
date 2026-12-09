# Dokumentasi Person B — Cart & Checkout Transaction

## Endpoint

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | `/api/checkout` | `BUYER` (login wajib) | Memproses keranjang belanja dalam satu database transaction → `201 Created` |

### Header

- `Authorization: Bearer <token>` (wajib, role `BUYER`)
- `Content-Type: application/json`
- `Idempotency-Key: <uuid>` (opsional, dikirim otomatis oleh frontend untuk mencegah transaksi ganda akibat klik ganda atau retry jaringan)

### Request Body

```json
{
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 3, "quantity": 1 }
  ]
}
```

Aturan validasi input (`server/src/modules/checkout/checkout.validation.js`):

- `items` harus berupa array non-kosong.
- Setiap item wajib memiliki `productId` (integer ≥ 1) dan `quantity` (integer ≥ 1).
- Jika `productId` yang sama muncul lebih dari sekali dalam satu request, kuantitasnya digabung dan diurutkan berdasarkan `productId` ascending (`ASC`) agar tidak melanggar `@@unique([orderId, productId])` serta mencegah deadlock row-lock di PostgreSQL.
- Field harga (`price`, `totalAmount`) dari client diabaikan sepenuhnya; perhitungan selalu dilakukan di backend berdasarkan harga terbaru di database.

### Respons Sukses (`201 Created`)

Struktur respons dibuat konsisten dengan `GET /api/orders/:id` milik Person C:

```json
{
  "id": 12,
  "status": "PENDING",
  "totalAmount": 13500,
  "createdAt": "2026-12-10T01:00:00.000Z",
  "updatedAt": "2026-12-10T01:00:00.000Z",
  "buyer": {
    "id": 2,
    "name": "Budi Santoso",
    "email": "budi@kantin.test"
  },
  "items": [
    {
      "id": 21,
      "productId": 1,
      "quantity": 2,
      "price": 4000,
      "subtotal": 8000,
      "product": { "id": 1, "name": "Air Mineral" }
    },
    {
      "id": 22,
      "productId": 3,
      "quantity": 1,
      "price": 5500,
      "subtotal": 5500,
      "product": { "id": 3, "name": "Teh Botol" }
    }
  ],
  "logs": [
    {
      "id": 30,
      "action": "CHECKOUT",
      "oldStatus": null,
      "newStatus": "PENDING",
      "createdAt": "2026-12-10T01:00:00.000Z",
      "actor": { "id": 2, "name": "Budi Santoso", "role": "BUYER" }
    }
  ]
}
```

### Kode Error

| Status | Penyebab |
|---|---|
| `400` | Body JSON tidak valid, `items` kosong, `productId`/`quantity` tidak valid, atau `Idempotency-Key` terlalu panjang |
| `401` | Belum login atau token JWT tidak valid |
| `403` | User bukan `BUYER` (mis. akun `ADMIN` mencoba checkout) |
| `404` | Satu atau lebih `productId` tidak ditemukan di database |
| `409` | Stok produk habis (`0`), stok kurang dari `quantity`, produk tidak aktif (`isActive: false`), atau stok berubah saat diproses |

Setiap error validasi/stok menyertakan array `errors` berisi detail per item (termasuk `productId`, `productName`, `requested`, dan `available`) agar frontend bisa langsung menampilkan item bermasalah dan menyinkronkan angka stok di keranjang.

---

## Alur Database Transaction

Seluruh operasi checkout berjalan di dalam satu `prisma.$transaction` (`server/src/modules/checkout/checkout.logic.js`):

```text
BEGIN TRANSACTION
  1. Ambil data produk terbaru berdasarkan daftar productId (id, name, price, stock, isActive)
  2. Validasi seluruh produk: ada, isActive = true, stock > 0, dan stock >= quantity
  3. Hitung price (snapshot DB), subtotal = price * quantity, dan totalAmount di backend
  4. Kurangi stok tiap produk (urut productId ASC) secara atomik:
       UPDATE products SET stock = stock - quantity
       WHERE id = ? AND is_active = true AND stock >= quantity
     Jika count === 0 -> lempar HttpError(409) -> ROLLBACK
  5. Simpan data ke tabel `orders` (status = PENDING)
  6. Simpan rincian ke tabel `order_items` (price snapshot & subtotal)
  7. Simpan catatan ke tabel `activity_logs` (action = 'CHECKOUT', oldStatus = null, newStatus = 'PENDING')
COMMIT
```

Jika terjadi kegagalan pada langkah mana pun (misalnya item ke-2 stoknya kurang atau penulisan order gagal), PostgreSQL/Prisma melakukan **ROLLBACK** penuh sehingga stok item ke-1 tidak berkurang dan tidak ada order/log setengah jadi yang tersimpan.

---

## Pencegahan Stok Berkurang Dua Kali (Double Request & Race Condition)

Pengamanan diterapkan berlapis di frontend, backend, dan database:

1. **Lapisan Frontend (`CartPage.jsx`):**
   - Tombol checkout langsung nonaktif (`submitting`) dan dikunci dengan `useRef` sinkron (`submittingRef`) agar klik ganda tidak mengirim dua HTTP request.
   - Setiap komposisi keranjang menghasilkan `Idempotency-Key` unik (`crypto.randomUUID()`).
2. **Lapisan Backend (`checkout.logic.js`):**
   - Header `Idempotency-Key` diikat per `(userId, key)` dengan TTL 5 menit.
   - Jika dua request identik masuk bersamaan (`in_flight`) atau dikirim ulang setelah berhasil (`completed`), backend mengembalikan hasil transaksi yang sama tanpa menjalankan transaksi kedua. Dengan demikian stok hanya berkurang sekali walaupun stok masih melimpah.
   - Jika request gagal (mis. 409 stok kurang), key otomatis dihapus agar buyer bisa memperbaiki keranjang dan mencoba lagi.
3. **Lapisan Database (`prisma.$transaction` + atomic `updateMany`):**
   - Pengurangan stok memakai syarat `where: { id, isActive: true, stock: { gte: quantity } }` dengan urutan `productId ASC` untuk mencegah deadlock.
   - Bila dua buyer berbeda membeli produk terakhir di waktu bersamaan tanpa `Idempotency-Key`, hanya satu transaksi yang mendapat `count = 1`; transaksi lainnya mendapat `count = 0`, mengembalikan `409`, dan di-rollback sehingga stok tidak pernah negatif.

---

## Struktur Database yang Dikelola Person B

Sudah didefinisikan di `server/prisma/schema.prisma`:

- **`orders`**: `id`, `user_id`, `total_amount`, `status` (default `PENDING`), `created_at`, `updated_at`.
- **`order_items`**: `id`, `order_id`, `product_id`, `quantity`, `price` (snapshot harga saat checkout), `subtotal`, dengan constraint `@@unique([order_id, product_id])`.

---

## Modul Frontend & Integrasi dengan Tim

### File Frontend Person B

- `client/src/context/CartContext.jsx` — state keranjang global persisten (`localStorage` key `kantin_cart`).
- `client/src/pages/cart/CartPage.jsx` — halaman `/cart` (role `BUYER`).
- `client/src/components/cart/CartItemRow.jsx` — tampilan produk, kontrol ubah jumlah (`-`, input angka, `+`), subtotal, dan tombol hapus.
- `client/src/components/cart/CartSummary.jsx` — ringkasan pembelian, info pembayaran mandiri Kantin Kejujuran, dan tombol checkout.
- `client/src/components/cart/CheckoutSuccess.jsx` — halaman hasil transaksi setelah checkout berhasil (nomor pesanan, status, rincian item, total akhir backend, link ke `/orders/:id` & `/orders`).
- `client/src/main.jsx` & `client/src/components/Navbar.jsx` — memasang `CartProvider` dan badge jumlah item pada menu `Keranjang`.

### Cara Integrasi untuk Person A (`CatalogPage` & `ProductDetailPage`)

Person A cukup mengimpor hook `useCart` dari `CartContext.jsx` lalu memanggil `addItem(product, quantity)`:

```jsx
import { useCart } from '../../context/CartContext.jsx';

const { addItem } = useCart();

// product boleh langsung objek dari GET /api/products: { id, name, price, stock, category }
addItem(product, 1);
```

- Jika `product.stock <= 0`, `addItem` otomatis menolak dan mengembalikan `false`.
- Jika produk sudah ada di keranjang, kuantitas akan ditambahkan dan dibatasi maksimal sebesar `product.stock`.

### Keselarasan dengan Person C & Person D

- **Person C (Orders):** Checkout mengurangi stok saat order dibuat (`PENDING`) dan menulis baris `activity_logs` dengan `action: 'CHECKOUT'`, `oldStatus: null`, `newStatus: 'PENDING'`. Setelah checkout berhasil, buyer bisa langsung klik **Lihat Detail Pesanan** menuju `/orders/:id` milik Person C.
- **Person D (Auth & Dashboard):** Endpoint `POST /api/checkout` dilindungi `authenticate` + `authorize('BUYER')` dan data `orders` + `order_items` yang dibuat langsung terbaca oleh agregasi dashboard Person D.

---

## Cara Menjalankan Pengujian

```bash
cd server
npm run test:b
```

Skrip `server/scripts/uji-person-b.mjs` menjalankan **10 pemeriksaan otomatis** yang mencakup seluruh tanggung jawab pengujian Person B:

1. Validasi payload (keranjang kosong, `productId`/`quantity` tidak valid, penggabungan item duplikat & pengurutan `ASC`).
2. Checkout dengan stok mencukupi (order `PENDING`, stok berkurang, `activity_logs` `CHECKOUT` tercatat).
3. Checkout dengan stok tidak mencukupi dan stok `0` (ditolak `409`, stok tetap utuh).
4. Checkout produk tidak aktif (`409`) dan produk tidak ditemukan (`404`).
5. Pembelian beberapa produk sekaligus dan perhitungan `subtotal` & `totalAmount` murni di backend (mengabaikan manipulasi harga dari client).
6. Rollback penuh ketika salah satu item gagal saat validasi stok.
7. Rollback penuh ketika item kedua gagal di tengah update stok atomik.
8. Rollback penuh ketika `order.create` gagal setelah stok sempat dikurangi.
9. Request ganda dengan `Idempotency-Key` sama (concurrent + retry) hanya membuat 1 order dan mengurangi stok sekali.
10. Request bersamaan tanpa `Idempotency-Key` saat stok terbatas hanya meloloskan 1 transaksi dan tidak pernah membuat stok negatif.
