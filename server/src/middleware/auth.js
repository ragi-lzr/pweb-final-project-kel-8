// Middleware autentikasi & otorisasi — milik Person D.
//
// Pemakaian di modul lain:
//   router.post('/', authenticate, authorize('ADMIN'), controller.create);   // admin saja
//   router.post('/', authenticate, authorize('BUYER'), controller.checkout); // buyer saja
//   router.get('/mine', authenticate, controller.mine);                       // user login mana pun
//
// Setelah authenticate berhasil, req.user = { id, role }.
import jwt from 'jsonwebtoken';

// authenticate: memastikan request membawa token JWT yang valid.
// Gagal → 401 (belum login / token rusak / kedaluwarsa).
export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Silakan login terlebih dahulu' });
  }

  try {
    // jwt.verify mengecek tanda tangan (pakai JWT_SECRET) dan masa berlaku token
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: Number(payload.sub), role: payload.role };
    next();
  } catch {
    return res.status(401).json({ message: 'Sesi tidak valid atau sudah kedaluwarsa' });
  }
}

// authorize: memastikan role user termasuk yang diizinkan.
// Dipasang SETELAH authenticate. Gagal → 403 (sudah login, tapi tidak berhak).
export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses' });
    }
    next();
  };
}
