// Helper fetch bersama — dipakai semua halaman. Perubahan lewat PR.
// Contoh: const products = await apiFetch('/products?page=1');
//         await apiFetch('/checkout', { method: 'POST', body: { items } });
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const TOKEN_KEY = 'kantin_token';

// Person D — penyimpanan token JWT di localStorage
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch(path, { body, headers, ...options } = {}) {
  const finalHeaders = { ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';

  // Tempelkan token login (jika ada) agar backend tahu siapa yang meminta
  const token = getToken();
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    // 401 saat membawa token = token rusak/kedaluwarsa → keluarkan user.
    // (401 tanpa token, mis. login gagal, tidak perlu memicu logout.)
    if (res.status === 401 && token) {
      clearToken();
      window.dispatchEvent(new Event('auth:logout'));
    }
    const error = new Error(data?.message || `Permintaan gagal (${res.status})`);
    error.status = res.status;
    error.errors = data?.errors || [];
    throw error;
  }
  return data;
}

// Format rupiah: formatRupiah(12000) → "Rp 12.000"
export function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value ?? 0);
}
