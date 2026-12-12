
import { HttpError } from '../../lib/http.js';

export function validateProductPayload(body, isUpdate = false) {
  const errors = [];
  const payload = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Data produk tidak valid');
  }

  const allowedFields = [
    'categoryId',
    'name',
    'description',
    'price',
    'stock',
    'isActive',
  ];

  for (const field of Object.keys(body)) {
    if (!allowedFields.includes(field)) {
      errors.push({
        field,
        message: 'Field tidak dikenali',
      });
    }
  }

  // Validasi kategori.
  if (!isUpdate || body.categoryId !== undefined) {
    if (!Number.isInteger(body.categoryId) || body.categoryId < 1) {
      errors.push({
        field: 'categoryId',
        message: 'Kategori wajib dipilih dan harus berupa ID yang valid',
      });
    } else {
      payload.categoryId = body.categoryId;
    }
  }

  // Validasi nama produk.
  if (!isUpdate || body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      errors.push({
        field: 'name',
        message: 'Nama produk wajib diisi',
      });
    } else {
      payload.name = body.name.trim();
    }
  }

  // Validasi deskripsi.
  if (body.description !== undefined) {
    if (
      body.description !== null &&
      typeof body.description !== 'string'
    ) {
      errors.push({
        field: 'description',
        message: 'Deskripsi harus berupa teks',
      });
    } else {
      payload.description = body.description?.trim() || null;
    }
  }

  // Validasi harga.
  if (!isUpdate || body.price !== undefined) {
    if (!Number.isInteger(body.price) || body.price < 1) {
      errors.push({
        field: 'price',
        message: 'Harga harus berupa bilangan bulat lebih dari 0',
      });
    } else {
      payload.price = body.price;
    }
  }

  // Validasi stok.
  if (body.stock !== undefined) {
    if (!Number.isInteger(body.stock) || body.stock < 0) {
      errors.push({
        field: 'stock',
        message: 'Stok harus berupa bilangan bulat minimal 0',
      });
    } else {
      payload.stock = body.stock;
    }
  }

  // Validasi status aktif.
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') {
      errors.push({
        field: 'isActive',
        message: 'Status produk harus berupa boolean',
      });
    } else {
      payload.isActive = body.isActive;
    }
  }

  // Update tidak boleh mengirim data kosong.
  if (isUpdate && Object.keys(payload).length === 0 && errors.length === 0) {
    errors.push({
      field: 'body',
      message: 'Minimal satu field harus diperbarui',
    });
  }

  if (errors.length > 0) {
    throw new HttpError(400, 'Data produk tidak valid', errors);
  }

  return payload;
}
