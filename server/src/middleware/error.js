// Penanganan 404 dan error terpusat. Express 5 otomatis meneruskan error
// dari fungsi async ke sini, jadi controller tidak perlu try/catch.
import { Prisma } from '../../generated/prisma/client.ts';

export function notFound(req, res) {
  res.status(404).json({ message: `Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Dicek paling awal karena error dari express.json() juga punya err.status = 400
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Body JSON tidak valid' });
  }
  if (err.status) {
    return res.status(err.status).json({ message: err.message, errors: err.errors });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') return res.status(409).json({ message: 'Data sudah ada (duplikat)' });
    if (err.code === 'P2025') return res.status(404).json({ message: 'Data tidak ditemukan' });
  }
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan pada server' });
}
