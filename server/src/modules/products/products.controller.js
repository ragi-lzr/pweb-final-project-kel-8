
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from './products.service.js';

import { validateProductPayload } from './products.validation.js';
import { parsePagination, paginated, HttpError } from '../../lib/http.js';

// GET /api/products
export async function listProducts(req, res) {
  const pagination = parsePagination(req.query);

  const categoryId = req.query.categoryId === undefined
    ? undefined
    : Number(req.query.categoryId);

  if (
    categoryId !== undefined &&
    (!Number.isInteger(categoryId) || categoryId < 1)
  ) {
    throw new HttpError(400, 'categoryId harus berupa ID kategori yang valid');
  }

  const query = {
    ...pagination,
    search: typeof req.query.search === 'string'
      ? req.query.search.trim()
      : undefined,
    categoryId,
    sortBy: req.query.sortBy,
    order: req.query.order,
  };

  const { data, total } = await getProducts(query);

  res.status(200).json(
    paginated(data, total, pagination)
  );
}

// GET /api/products/:id
export async function showProduct(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(400, 'ID produk tidak valid');
  }

  const product = await getProductById(id);

  res.status(200).json({ data: product });
}

// POST /api/products
export async function storeProduct(req, res) {
  const payload = validateProductPayload(req.body);
  const product = await createProduct(payload);

  res.status(201).json({
    message: 'Produk berhasil ditambahkan',
    data: product,
  });
}

// PUT /api/products/:id
export async function editProduct(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(400, 'ID produk tidak valid');
  }

  const payload = validateProductPayload(req.body, true);
  const product = await updateProduct(id, payload);

  res.status(200).json({
    message: 'Produk berhasil diperbarui',
    data: product,
  });
}

// DELETE /api/products/:id
export async function removeProduct(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(400, 'ID produk tidak valid');
  }

  await deleteProduct(id);

  res.status(200).json({
    message: 'Produk berhasil dinonaktifkan',
  });
}
