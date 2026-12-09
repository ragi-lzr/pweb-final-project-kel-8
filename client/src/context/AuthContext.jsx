// Person D — menyimpan user yang sedang login untuk seluruh aplikasi.
// Pakai di komponen: const { user, loading, login, register, logout } = useAuth();
import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, clearToken, getToken, saveToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { id, name, email, role } atau null
  // loading = true selama kita belum tahu apakah token tersimpan masih valid
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  // Saat aplikasi pertama dibuka (atau di-refresh): pulihkan sesi dari token tersimpan
  useEffect(() => {
    if (!getToken()) return;

    apiFetch('/auth/me')
      .then((me) => setUser(me))
      .catch(() => {
        clearToken();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // services/api.js memancarkan 'auth:logout' bila server membalas 401 (token kedaluwarsa)
  useEffect(() => {
    function handleForcedLogout() {
      setUser(null);
    }
    window.addEventListener('auth:logout', handleForcedLogout);
    return () => window.removeEventListener('auth:logout', handleForcedLogout);
  }, []);

  async function login(email, password) {
    const result = await apiFetch('/auth/login', { method: 'POST', body: { email, password } });
    saveToken(result.token);
    setUser(result.user);
    return result.user;
  }

  async function register(name, email, password) {
    const result = await apiFetch('/auth/register', { method: 'POST', body: { name, email, password } });
    saveToken(result.token);
    setUser(result.user);
    return result.user;
  }

  // JWT bersifat stateless: logout cukup dengan menghapus token di browser.
  // Token lama sebenarnya tetap sah sampai kedaluwarsa (JWT_EXPIRES_IN).
  function logout() {
    clearToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus dipakai di dalam <AuthProvider> (lihat main.jsx)');
  }
  return context;
}
