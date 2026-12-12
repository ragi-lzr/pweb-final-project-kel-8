import { HttpError } from '../../lib/http.js';

export function validateCategoryPayload(body, isUpdate = false) {
  const errors = [];

  const { name, description } = body ?? {};

  if (!isUpdate || name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      errors.push({
        field: 'name',
        message: 'Nama kategori wajib diisi',
      });
    }
  }

  if (
    description !== undefined &&
    description !== null &&
    typeof description !== 'string'
  ) {
    errors.push({
      field: 'description',
      message: 'Deskripsi harus berupa teks',
    });
  }

  if (errors.length > 0) {
    throw new HttpError(400, 'Data kategori tidak valid', errors);
  }

  return {
    ...(name !== undefined && { name: name.trim() }),
    ...(description !== undefined && {
      description: description?.trim() || null,
    }),
  };
}