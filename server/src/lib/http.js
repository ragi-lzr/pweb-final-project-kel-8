// Helper kecil yang dipakai semua modul.

// Error dengan status HTTP. Lempar dari service, ditangkap oleh errorHandler.
// Contoh: throw new HttpError(409, 'Stok tidak mencukupi');
//         throw new HttpError(400, 'Data tidak valid', [{ field: 'email', message: 'Wajib diisi' }]);
export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// Placeholder untuk endpoint yang belum dikerjakan (hapus setelah diimplementasikan).
export function notImplemented(owner) {
  return (req, res) => {
    res.status(501).json({ message: `Belum diimplementasikan (${owner}): ${req.method} ${req.originalUrl}` });
  };
}

// Membaca ?page=&limit= dengan nilai default & batas maksimum sesuai kontrak API.
export function parsePagination(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
}

// Membentuk response daftar: { data, meta: { page, limit, total, totalPages } }
export function paginated(data, total, { page, limit }) {
  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
