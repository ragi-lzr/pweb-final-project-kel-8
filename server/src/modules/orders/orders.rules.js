// Person C - aturan transisi status pesanan.
// File ini sengaja tidak mengimpor apa pun (tanpa Prisma, tanpa Express) supaya
// aturannya bisa diuji langsung tanpa database: npm run test:c
//
// Tabel STATUS_ACTIONS adalah SATU-SATUNYA sumber aturan status. Backend dan
// tombol di frontend sama-sama membaca dari sini, jadi tidak ada aturan ganda.

export const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

// Tiap aksi: status tujuan + status asal yang diizinkan per role.
// Role yang tidak terdaftar berarti tidak berhak melakukan aksi itu.
export const STATUS_ACTIONS = {
  CONFIRM: {
    to: 'CONFIRMED',
    from: { ADMIN: ['PENDING'] },
  },
  COMPLETE: {
    to: 'COMPLETED',
    from: { ADMIN: ['CONFIRMED'] },
  },
  CANCEL: {
    to: 'CANCELLED',
    // BELUM DISEPAKATI TIM: apakah admin boleh membatalkan pesanan yang sudah
    // CONFIRMED, dan apakah buyer boleh membatalkan selain PENDING.
    // Lihat docs/person-c/README.md bagian "Aturan transisi status".
    from: { ADMIN: ['PENDING', 'CONFIRMED'], BUYER: ['PENDING'] },
  },
};

// Status yang stoknya SUDAH dikurangi saat checkout (Person B mengurangi stok
// di dalam transaksi checkout, jadi order PENDING sudah memotong stok).
// Hanya dari status inilah pembatalan perlu mengembalikan stok.
export const STOCK_DEDUCTED_STATUSES = ['PENDING', 'CONFIRMED'];

// Status tujuan yang boleh dikirim ke PATCH /orders/:id/status -> nama aksi untuk activity log
export const ACTION_BY_TARGET = { CONFIRMED: 'CONFIRM', COMPLETED: 'COMPLETE' };

// Status asal yang diizinkan untuk satu aksi oleh satu role. Kosong = tidak berhak.
export function allowedFrom(action, role) {
  return STATUS_ACTIONS[action]?.from[role] ?? [];
}

// Apakah role boleh menjalankan aksi pada pesanan yang statusnya sekarang `status`.
export function canDo(action, role, status) {
  return allowedFrom(action, role).includes(status);
}

// Apakah pembatalan dari status ini harus mengembalikan stok.
export function shouldReturnStock(status) {
  return STOCK_DEDUCTED_STATUSES.includes(status);
}
