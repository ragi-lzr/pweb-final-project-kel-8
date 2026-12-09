// Person D — service: logika autentikasi & akses database.
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/database.js';
import { HttpError } from '../../lib/http.js';

// Field user yang boleh dikirim ke client. passwordHash TIDAK PERNAH ikut.
export const publicUserSelect = { id: true, name: true, email: true, role: true };

// Jumlah putaran hashing bcrypt. Makin besar makin aman tapi makin lambat; 10 adalah nilai umum.
const SALT_ROUNDS = 10;

// Pesan sama untuk "email tidak ada" dan "password salah",
// supaya orang lain tidak bisa menebak email mana yang terdaftar.
const LOGIN_FAILED = 'Email atau password salah';

// Membuat token JWT berisi id (sub) dan role user.
// Isi token bisa dibaca siapa saja (hanya di-encode, tidak dienkripsi),
// tapi tidak bisa dipalsukan tanpa JWT_SECRET.
export function signToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

export async function register({ name, email, password }) {
  const cleanEmail = normalizeEmail(email);

  const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existing) {
    throw new HttpError(409, 'Email sudah terdaftar', [{ field: 'email', message: 'Email sudah terdaftar' }]);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // Role sengaja tidak diambil dari body: registrasi publik selalu BUYER.
  const user = await prisma.user.create({
    data: { name: name.trim(), email: cleanEmail, passwordHash, role: 'BUYER' },
    select: publicUserSelect,
  });

  return { user, token: signToken(user) };
}

export async function login({ email, password }) {
  // Di sini passwordHash memang diambil, karena perlu dicocokkan. Tidak dikirim ke client.
  const found = await prisma.user.findUnique({ where: { email: normalizeEmail(email) } });
  if (!found) {
    throw new HttpError(401, LOGIN_FAILED);
  }

  const passwordMatches = await bcrypt.compare(password, found.passwordHash);
  if (!passwordMatches) {
    throw new HttpError(401, LOGIN_FAILED);
  }

  const user = { id: found.id, name: found.name, email: found.email, role: found.role };
  return { user, token: signToken(user) };
}

export async function getMe(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect });
  if (!user) {
    // Token masih valid tapi user-nya sudah tidak ada di database
    throw new HttpError(401, 'Sesi tidak valid atau sudah kedaluwarsa');
  }
  return user;
}
