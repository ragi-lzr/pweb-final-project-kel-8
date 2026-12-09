# Dokumentasi Person D — Autentikasi & Dashboard

## Autentikasi (Person D)

Token JWT dikirim lewat header `Authorization: Bearer <token>`. Kode **401** berarti belum login atau token tidak valid, sedangkan **403** berarti sudah login tetapi role-nya tidak berhak.

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | `/api/auth/register` | publik | membuat akun BUYER → 201 `{ user, token }`; 400 validasi, 409 email terpakai |
| POST | `/api/auth/login` | publik | 200 `{ user, token }`; 401 "Email atau password salah" |
| GET | `/api/auth/me` | login | data user yang sedang login |

Logout dilakukan di frontend dengan menghapus token. JWT bersifat stateless, jadi token lama tetap sah sampai kedaluwarsa (`JWT_EXPIRES_IN`, default 1 hari).

## Dashboard (Person D, khusus ADMIN)

Filter bersama: `?from=YYYY-MM-DD&to=YYYY-MM-DD&categoryId=`. Tanggal bersifat inklusif dan dihitung dalam WIB.

| Endpoint | Isi |
|---|---|
| `GET /api/dashboard/summary` | `{ totalOrders, revenue, soldItems, availableProducts }` |
| `GET /api/dashboard/status-distribution` | jumlah order per status (4 status) |
| `GET /api/dashboard/top-products?limit=5` | produk terlaris |
| `GET /api/dashboard/sales?groupBy=day\|month` | omzet & jumlah order per hari/bulan |
| `GET /api/dashboard/by-category` | item terjual & omzet per kategori |

**Definisi angka:**

| Angka | Definisi |
|---|---|
| Total transaksi | jumlah order dalam filter, semua status |
| Omzet | jumlah subtotal item dari order **COMPLETED** (tanpa filter kategori = `SUM(total_amount)` order COMPLETED) |
| Item terjual / produk terlaris | jumlah `quantity` dari order **COMPLETED** |
| Produk tersedia | produk aktif dengan stok > 0 (tidak terpengaruh filter tanggal) |
| Filter kategori | order dihitung jika memuat produk kategori tsb.; omzet hanya dari item kategori tsb. |

Semua angka dihitung dengan agregasi di database (`count`, `aggregate`, `groupBy`, SQL `GROUP BY`), bukan dari daftar yang di-paginate, sehingga rekap mencakup seluruh data yang memenuhi filter. Dashboard memperbarui datanya otomatis setiap 10 detik.

