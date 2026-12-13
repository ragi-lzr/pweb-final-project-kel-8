# Entity Relationship Diagram (ERD) — Kantin Kejujuran

Dokumentasi rancangan database relasional **Kantin Kejujuran** menggunakan **PostgreSQL** dan **Prisma ORM** (sesuai `server/prisma/schema.prisma`).

---

## 1. Diagram ERD

```mermaid
erDiagram
    users {
        int id PK "AUTO_INCREMENT"
        varchar name "NOT NULL"
        varchar email UK "NOT NULL, UNIQUE"
        varchar password_hash "NOT NULL"
        Role role "DEFAULT BUYER (BUYER | ADMIN)"
        timestamp created_at "DEFAULT NOW()"
    }

    categories {
        int id PK "AUTO_INCREMENT"
        varchar name UK "NOT NULL, UNIQUE"
        text description "NULLABLE"
    }

    products {
        int id PK "AUTO_INCREMENT"
        int category_id FK "NOT NULL -> categories.id"
        varchar name "NOT NULL"
        text description "NULLABLE"
        int price "NOT NULL (Rupiah)"
        int stock "DEFAULT 0"
        boolean is_active "DEFAULT true"
        timestamp created_at "DEFAULT NOW()"
        timestamp updated_at "AUTO UPDATE"
    }

    orders {
        int id PK "AUTO_INCREMENT"
        int user_id FK "NOT NULL -> users.id"
        int total_amount "NOT NULL (Rupiah)"
        OrderStatus status "DEFAULT PENDING, INDEX"
        timestamp created_at "DEFAULT NOW(), INDEX"
        timestamp updated_at "AUTO UPDATE"
    }

    order_items {
        int id PK "AUTO_INCREMENT"
        int order_id FK "NOT NULL -> orders.id (ON DELETE CASCADE)"
        int product_id FK "NOT NULL -> products.id"
        int quantity "NOT NULL"
        int price "NOT NULL (snapshot harga saat checkout)"
        int subtotal "NOT NULL (price * quantity)"
    }

    activity_logs {
        int id PK "AUTO_INCREMENT"
        int order_id FK "NOT NULL -> orders.id (ON DELETE CASCADE)"
        int actor_id FK "NOT NULL -> users.id"
        varchar action "NOT NULL (CHECKOUT | CONFIRM | COMPLETE | CANCEL)"
        OrderStatus old_status "NULLABLE"
        OrderStatus new_status "NULLABLE"
        timestamp created_at "DEFAULT NOW()"
    }

    categories ||--o{ products : "memiliki (1:N)"
    users ||--o{ orders : "membuat (1:N)"
    orders ||--|{ order_items : "induk-detail (1:N)"
    products ||--o{ order_items : "tercatat di (1:N)"
    orders ||--o{ activity_logs : "riwayat status (1:N)"
    users ||--o{ activity_logs : "pelaku aksi (1:N)"
```

---

## 2. Enum Database

| Enum | Nilai | Keterangan |
|---|---|---|
| `Role` | `BUYER`, `ADMIN` | Hak akses pengguna (pembeli vs pengelola kantin) |
| `OrderStatus` | `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED` | Alur status transaksi (`PENDING → CONFIRMED → COMPLETED` atau `PENDING/CONFIRMED → CANCELLED`) |

---

## 3. Penjelasan Relasi Antar Tabel

1. **`categories` → `products` (One-to-Many / 1:N)**  
   Satu kategori (mis. *Makanan Ringan*, *Minuman*, *Alat Tulis*) dapat memiliki banyak produk; setiap produk wajib termasuk dalam satu kategori (`products.category_id`).
2. **`users` → `orders` (One-to-Many / 1:N)**  
   Satu pembeli (`BUYER`) dapat melakukan banyak transaksi pembelian (`orders.user_id`).
3. **`orders` → `order_items` (Relasi Induk–Detail / 1:N)**  
   Satu pesanan (`orders`) memiliki satu atau lebih rincian barang (`order_items`). Menghapus order otomatis menghapus `order_items` terkait (`ON DELETE CASCADE`).
4. **`orders` ↔ `products` melalui `order_items` (Many-to-Many / M:N)**  
   Satu pesanan dapat memuat banyak produk berbeda, dan satu produk dapat muncul di banyak pesanan berbeda. Tabel penghubung `order_items` memiliki constraint **`UNIQUE(order_id, product_id)`** agar produk yang sama tidak duplikat dalam satu pesanan, serta menyimpan `price` sebagai **snapshot harga saat checkout** sehingga perubahan harga produk di masa depan tidak mengubah total riwayat transaksi lama.
5. **`orders` → `activity_logs` & `users` → `activity_logs` (One-to-Many / 1:N)**  
   Setiap aksi penting pada pesanan (`CHECKOUT`, `CONFIRM`, `COMPLETE`, `CANCEL`) dicatat beserta pelaku (`actor_id`), status lama (`old_status`), status baru (`new_status`), dan waktunya (`created_at`).

---

## 4. Ringkasan Tabel, Constraint, dan Penanggung Jawab

| Tabel | Primary Key | Foreign Key | Constraint / Index Khusus | Penanggung Jawab |
|---|---|---|---|---|
| `users` | `id` | — | `UNIQUE(email)` | Person D |
| `categories` | `id` | — | `UNIQUE(name)` | Person A |
| `products` | `id` | `category_id → categories(id)` | — | Person A (kolab. Person B) |
| `orders` | `id` | `user_id → users(id)` | `INDEX(status)`, `INDEX(created_at)` | Person B (kolab. Person C) |
| `order_items` | `id` | `order_id → orders(id)` (`CASCADE`), `product_id → products(id)` | `UNIQUE(order_id, product_id)` | Person B (kolab. Person A) |
| `activity_logs` | `id` | `order_id → orders(id)` (`CASCADE`), `actor_id → users(id)` | — | Person C (kolab. Person D) |
