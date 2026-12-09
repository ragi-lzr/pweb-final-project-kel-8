# Checklist Person D — Authentication & Dashboard

Centang (`[x]`) hanya jika sudah diuji, bukan sekadar ditulis. Kolom bukti diisi rujukan kasus di `BUKTI-UJI.md`.

## Kesepakatan tim (hari 1–2)

- [ ] Skema `User` + enum `Role` disepakati dan masuk `schema.prisma`
- [ ] Format response & kode error (CLAUDE.md) disepakati
- [ ] Definisi omzet (`SOLD_STATUSES`) disepakati tim
- [ ] Nama parameter filter tanggal (`from`, `to`) disamakan dengan daftar pesanan Person C
- [ ] `services/api.js` & `ProtectedRoute` diumumkan ke Person A/B/C

## Backend — Auth (`/d-auth`)

- [x] `POST /api/auth/register` (hanya BUYER, 400/409) — bukti: A4–A6
- [x] `POST /api/auth/login` (401 generik) — bukti: A1–A3
- [x] `GET /api/auth/me` — bukti: A7–A8
- [x] Middleware `authenticate` (401) & `authorize` (403) — bukti: A9–A11
- [x] Seed admin + 2 buyer (password di-hash, `upsert`)
- [x] `.env.example` berisi `JWT_SECRET`, `JWT_EXPIRES_IN`, `SEED_PASSWORD` (dari scaffold)
- [x] Mode SEMENTARA scaffold dihapus: `middleware/auth.js`, `ProtectedRoute.jsx`, `Navbar.jsx`

## Backend — Dashboard (`/d-dashboard`)

- [x] `GET /api/dashboard/summary` — bukti: D1, D2
- [x] `GET /api/dashboard/status-distribution` — bukti: D3
- [x] `GET /api/dashboard/top-products` — bukti: D4
- [x] `GET /api/dashboard/sales` (day/month)
- [x] `GET /api/dashboard/by-category`
- [x] Validasi filter tanggal — bukti: D7

## Frontend

- [x] `AuthContext` (pulihkan sesi saat refresh, logout saat 401)
- [x] Halaman Login & Register (loading, error per field)
- [x] `ProtectedRoute` + halaman "Akses ditolak"
- [x] `Navbar` berdasarkan role
- [x] Dashboard: StatCard, StatusChart, SalesChart, TopProductsTable, per kategori
- [x] Filter tanggal & kategori (dropdown dari API — menunggu `GET /api/categories` Person A)
- [x] Auto-refresh 10 detik + "Diperbarui pukul …" — bukti: D5
- [x] Keadaan memuat / kosong / error di semua halaman D
- [x] Responsif (cek lebar ponsel)

## Pengujian & dokumentasi (`/d-uji`)

- [ ] `npm run test:d` lulus (atau SKIP beralasan)
- [x] Transaksi baru tercermin di dashboard — D5 (diuji dengan order yang disisipkan langsung ke DB; uji ulang lewat checkout Person B)
- [ ] Order CANCELLED tidak menambah omzet — D6
- [ ] Tangkapan layar di `docs/person-d/screenshots/`
- [ ] Bagian Auth & Dashboard di README (endpoint & definisi angka sudah; cara uji menyusul dari `/d-uji`)
- [ ] Review oleh agent `reviewer-d` tanpa temuan KRITIS
- [ ] Latihan `/d-latihan-demo` minimal sekali
