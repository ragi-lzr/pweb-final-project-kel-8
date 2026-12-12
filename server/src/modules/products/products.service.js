
import prisma from '../../config/database.js';
import { HttpError } from '../../lib/http.js';

// Field kategori disertakan dalam setiap hasil produk.
const productInclude = {
  category: {
    select: {
      id: true,
      name: true,
    },
  },
};

// Mengambil daftar produk dengan pencarian, filter, sorting, dan pagination.
export async function getProducts(query) {
  const {
    search,
    categoryId,
    sortBy = 'createdAt',
    order = 'desc',
    page,
    limit,
    skip,
  } = query;

  const where = {
    isActive: true,
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    }),
    ...(categoryId && { categoryId }),
  };

  const allowedSortFields = ['name', 'price', 'createdAt', 'stock'];
  const safeSortBy = allowedSortFields.includes(sortBy)
    ? sortBy
    : 'createdAt';

  const safeOrder = order === 'asc' ? 'asc' : 'desc';

  const [data, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: { [safeSortBy]: safeOrder },
      skip,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return { data, total };
}

// Mengambil detail satu produk.
export async function getProductById(id) {
  const product = await prisma.product.findFirst({
    where: { id, isActive: true },
    include: productInclude,
  });

  if (!product) {
    throw new HttpError(404, 'Produk tidak ditemukan');
  }

  return product;
}

// Menambahkan produk baru.
export async function createProduct(payload) {
  const category = await prisma.category.findUnique({
    where: { id: payload.categoryId },
  });

  if (!category) {
    throw new HttpError(404, 'Kategori tidak ditemukan');
  }

  return prisma.product.create({
    data: payload,
    include: productInclude,
  });
}

// Mengubah data produk.
export async function updateProduct(id, payload) {
  await getProductById(id);

  if (payload.categoryId !== undefined) {
    const category = await prisma.category.findUnique({
      where: { id: payload.categoryId },
    });

    if (!category) {
      throw new HttpError(404, 'Kategori tidak ditemukan');
    }
  }

  return prisma.product.update({
    where: { id },
    data: payload,
    include: productInclude,
  });
}

// Menonaktifkan produk tanpa menghapus riwayat transaksi.
export async function deleteProduct(id) {
  await getProductById(id);

  return prisma.product.update({
    where: { id },
    data: { isActive: false },
  });
}
