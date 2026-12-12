import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from './categories.service.js';

import { validateCategoryPayload } from './categories.validation.js';

export async function listCategories(req, res) {
  const categories = await getCategories();

  res.status(200).json({
    data: categories,
  });
}

export async function showCategory(req, res) {
  const id = Number(req.params.id);
  const category = await getCategoryById(id);

  res.status(200).json({
    data: category,
  });
}

export async function storeCategory(req, res) {
  const payload = validateCategoryPayload(req.body);
  const category = await createCategory(payload);

  res.status(201).json({
    message: 'Kategori berhasil ditambahkan',
    data: category,
  });
}

export async function editCategory(req, res) {
  const id = Number(req.params.id);
  const payload = validateCategoryPayload(req.body, true);
  const category = await updateCategory(id, payload);

  res.status(200).json({
    message: 'Kategori berhasil diperbarui',
    data: category,
  });
}

export async function removeCategory(req, res) {
  const id = Number(req.params.id);
  await deleteCategory(id);

  res.status(200).json({
    message: 'Kategori berhasil dihapus',
  });
}