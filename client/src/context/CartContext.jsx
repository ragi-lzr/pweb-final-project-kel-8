// Person B — State keranjang belanja global (persisten di localStorage).
// Person A cukup memanggil `const { addItem } = useCart()` lalu `addItem(product, qty)`
// dari halaman Katalog atau Detail Produk.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export const CART_STORAGE_KEY = 'kantin_cart';

const CartContext = createContext(null);

function normalizeCartItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const productId = Number(raw.productId ?? raw.id);
  const quantity = Math.floor(Number(raw.quantity));
  const price = Number(raw.price ?? 0);
  const stock = raw.stock === null || raw.stock === undefined ? null : Number(raw.stock);

  if (!Number.isInteger(productId) || productId < 1) return null;
  if (!Number.isInteger(quantity) || quantity < 1) return null;

  return {
    productId,
    name: String(raw.name || `Produk #${productId}`),
    price: Number.isFinite(price) && price >= 0 ? price : 0,
    stock: stock !== null && Number.isFinite(stock) && stock >= 0 ? stock : null,
    categoryName: raw.categoryName ?? raw.category?.name ?? '',
    quantity,
  };
}

function readStoredCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeCartItem).filter(Boolean);
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Abaikan jika storage penuh atau tidak tersedia
    }
  }, [items]);

  // Menambah produk ke keranjang. Menerima objek produk dari API ({ id, name, price, stock, category })
  // atau format item keranjang ({ productId, name, price, stock }).
  const addItem = useCallback((product, quantity = 1) => {
    const productId = Number(product?.productId ?? product?.id);
    const qtyToAdd = Math.floor(Number(quantity));
    if (!Number.isInteger(productId) || productId < 1) return false;
    if (!Number.isInteger(qtyToAdd) || qtyToAdd < 1) return false;

    const stock = product?.stock === null || product?.stock === undefined ? null : Number(product.stock);
    if (stock !== null && stock <= 0) return false;

    setItems((prev) => {
      const existing = prev.find((item) => item.productId === productId);
      const nextStock = stock !== null && Number.isFinite(stock) ? stock : (existing?.stock ?? null);
      const nextPrice = Number.isFinite(Number(product?.price)) ? Number(product.price) : (existing?.price ?? 0);
      const nextName = product?.name ? String(product.name) : (existing?.name ?? `Produk #${productId}`);
      const nextCategory = product?.categoryName ?? product?.category?.name ?? existing?.categoryName ?? '';

      if (existing) {
        const rawQty = existing.quantity + qtyToAdd;
        const clampedQty = nextStock !== null ? Math.min(rawQty, nextStock) : rawQty;
        return prev.map((item) =>
          item.productId === productId
            ? { ...item, name: nextName, price: nextPrice, stock: nextStock, categoryName: nextCategory, quantity: clampedQty }
            : item,
        );
      }

      const clampedQty = nextStock !== null ? Math.min(qtyToAdd, nextStock) : qtyToAdd;
      return [
        ...prev,
        {
          productId,
          name: nextName,
          price: nextPrice,
          stock: nextStock,
          categoryName: nextCategory,
          quantity: clampedQty,
        },
      ];
    });

    return true;
  }, []);

  const updateQuantity = useCallback((productId, nextQuantity) => {
    const qty = Math.floor(Number(nextQuantity));
    if (!Number.isFinite(qty) || qty <= 0) {
      setItems((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }

    setItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const clamped = item.stock !== null && item.stock > 0 ? Math.min(qty, item.stock) : qty;
        return { ...item, quantity: Math.max(1, clamped) };
      }),
    );
  }, []);

  const incrementItem = useCallback((productId) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        if (item.stock !== null && item.quantity >= item.stock) return item;
        return { ...item, quantity: item.quantity + 1 };
      }),
    );
  }, []);

  const decrementItem = useCallback((productId) => {
    setItems((prev) =>
      prev.flatMap((item) => {
        if (item.productId !== productId) return [item];
        if (item.quantity <= 1) return [];
        return [{ ...item, quantity: item.quantity - 1 }];
      }),
    );
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  // Menyinkronkan info stok terbaru saat backend mengembalikan error stok (409)
  const syncStockFromErrors = useCallback((errors) => {
    if (!Array.isArray(errors) || errors.length === 0) return;
    const availableByProduct = new Map();
    for (const err of errors) {
      if (err?.productId && typeof err.available === 'number') {
        availableByProduct.set(Number(err.productId), err.available);
      }
    }
    if (availableByProduct.size === 0) return;

    setItems((prev) =>
      prev.map((item) => {
        if (!availableByProduct.has(item.productId)) return item;
        return { ...item, stock: availableByProduct.get(item.productId) };
      }),
    );
  }, []);

  const value = useMemo(() => {
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const estimatedTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return {
      items,
      itemCount: items.length,
      totalItems,
      estimatedTotal,
      addItem,
      updateQuantity,
      incrementItem,
      decrementItem,
      removeItem,
      clearCart,
      syncStockFromErrors,
    };
  }, [items, addItem, updateQuantity, incrementItem, decrementItem, removeItem, clearCart, syncStockFromErrors]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart harus dipakai di dalam CartProvider');
  return ctx;
}
