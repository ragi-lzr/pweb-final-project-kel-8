
import prisma from '../../config/database.js';
import { HttpError } from '../../lib/http.js';

// Mengambil seluruh kategori beserta jumlah produknya.
export async function getCategories() {
  return prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });
}

// Mengambil satu kategori berdasarkan ID.
export async function getCategoryById(id) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });

  if (!category) {
    throw new HttpError(404, 'Kategori tidak ditemukan');
  }

  return category;
}

// Menambahkan kategori baru.
export async function createCategory({ name, description }) {
  const cleanName = name.trim();

  const existing = await prisma.category.findUnique({
    where: { name: cleanName },
  });

  if (existing) {
    throw new HttpError(409, 'Nama kategori sudah digunakan', [
      { field: 'name', message: 'Nama kategori sudah digunakan' },
    ]);
  }

  return prisma.category.create({
    data: {
      name: cleanName,
      description: description?.trim() || null,
    },
  });
}

// Mengubah kategori.
export async function updateCategory(id, { name, description }) {
  await getCategoryById(id);

  const cleanName = name.trim();

  const duplicate = await prisma.category.findFirst({
    where: {
      name: cleanName,
      NOT: { id },
    },
  });

  if (duplicate) {
    throw new HttpError(409, 'Nama kategori sudah digunakan', [
      { field: 'name', message: 'Nama kategori sudah digunakan' },
    ]);
  }

  return prisma.category.update({
    where: { id },
    data: {
      name: cleanName,
      description: description?.trim() || null,
    },
  });
}

// Menghapus kategori hanya jika belum memiliki produk.
export async function deleteCategory(id) {
  const category = await getCategoryById(id);

  if (category._count.products > 0) {
    throw new HttpError(
      409,
      'Kategori masih memiliki produk. Pindahkan produk terlebih dahulu.'
    );
  }

  return prisma.category.delete({
    where: { id },
  });
}
