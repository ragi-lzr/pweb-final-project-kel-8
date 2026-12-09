// Uji aturan transisi status Person C.
// Tidak butuh database maupun server, jadi bisa dijalankan kapan saja: npm run test:c
// Yang diuji adalah tabel aturan di src/modules/orders/orders.rules.js, yaitu
// sumber yang dipakai backend saat memutuskan boleh atau tidaknya sebuah transisi.
import assert from 'node:assert/strict';
import {
  ACTION_BY_TARGET,
  ORDER_STATUSES,
  allowedFrom,
  canDo,
  shouldReturnStock,
} from '../src/modules/orders/orders.rules.js';

let passed = 0;
function uji(nama, fn) {
  fn();
  passed += 1;
  console.log(`  OK  ${nama}`);
}

console.log('Aturan transisi status pesanan (Person C)');

uji('CONFIRM hanya dari PENDING, dan hanya oleh admin', () => {
  assert.deepEqual(allowedFrom('CONFIRM', 'ADMIN'), ['PENDING']);
  assert.deepEqual(allowedFrom('CONFIRM', 'BUYER'), []);
  assert.equal(canDo('CONFIRM', 'ADMIN', 'PENDING'), true);
  assert.equal(canDo('CONFIRM', 'ADMIN', 'CONFIRMED'), false);
});

uji('COMPLETE hanya dari CONFIRMED, dan hanya oleh admin', () => {
  assert.deepEqual(allowedFrom('COMPLETE', 'ADMIN'), ['CONFIRMED']);
  assert.equal(canDo('COMPLETE', 'ADMIN', 'PENDING'), false, 'PENDING tidak boleh langsung COMPLETED');
  assert.equal(canDo('COMPLETE', 'BUYER', 'CONFIRMED'), false);
});

uji('pesanan COMPLETED tidak bisa dibatalkan siapa pun', () => {
  for (const role of ['ADMIN', 'BUYER']) {
    assert.equal(canDo('CANCEL', role, 'COMPLETED'), false, `${role} seharusnya tidak bisa membatalkan COMPLETED`);
  }
});

uji('pesanan CANCELLED tidak bisa dibatalkan lagi (cegah pembatalan ganda)', () => {
  for (const role of ['ADMIN', 'BUYER']) {
    assert.equal(canDo('CANCEL', role, 'CANCELLED'), false);
  }
});

uji('buyer hanya bisa membatalkan pesanan PENDING', () => {
  assert.deepEqual(allowedFrom('CANCEL', 'BUYER'), ['PENDING']);
  assert.equal(canDo('CANCEL', 'BUYER', 'CONFIRMED'), false);
});

uji('status akhir tidak punya transisi keluar', () => {
  for (const status of ['COMPLETED', 'CANCELLED']) {
    for (const action of ['CONFIRM', 'COMPLETE', 'CANCEL']) {
      for (const role of ['ADMIN', 'BUYER']) {
        assert.equal(canDo(action, role, status), false, `${role} ${action} dari ${status} seharusnya ditolak`);
      }
    }
  }
});

uji('aksi atau role yang tidak dikenal selalu ditolak', () => {
  assert.deepEqual(allowedFrom('HAPUS', 'ADMIN'), []);
  assert.deepEqual(allowedFrom('CANCEL', 'SUPERADMIN'), []);
  assert.equal(canDo('CANCEL', undefined, 'PENDING'), false);
});

uji('stok dikembalikan hanya dari status yang stoknya sudah dipotong', () => {
  assert.equal(shouldReturnStock('PENDING'), true);
  assert.equal(shouldReturnStock('CONFIRMED'), true);
  assert.equal(shouldReturnStock('COMPLETED'), false);
  assert.equal(shouldReturnStock('CANCELLED'), false);
});

uji('setiap status yang boleh dibatalkan pasti mengembalikan stok', () => {
  // Menjaga agar aturan pembatalan dan aturan stok tidak pernah lepas satu sama lain:
  // kalau nanti ada status baru yang boleh dibatalkan padahal stoknya belum dipotong,
  // uji ini gagal sebelum stok jadi salah.
  for (const role of ['ADMIN', 'BUYER']) {
    for (const status of allowedFrom('CANCEL', role)) {
      assert.equal(shouldReturnStock(status), true, `pembatalan dari ${status} harus mengembalikan stok`);
    }
  }
});

uji('status tujuan PATCH hanya CONFIRMED & COMPLETED, dan semuanya status sah', () => {
  assert.deepEqual(Object.keys(ACTION_BY_TARGET), ['CONFIRMED', 'COMPLETED']);
  for (const status of Object.keys(ACTION_BY_TARGET)) {
    assert.ok(ORDER_STATUSES.includes(status));
  }
});

console.log(`\n${passed} pemeriksaan lulus.`);
