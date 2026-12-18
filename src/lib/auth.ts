// src/lib/auth.ts
// ⚠️ SECURITY NOTE: Token disimpan di localStorage untuk kemudahan implementasi.
// Risiko: Vulnerable terhadap XSS attack. 
// Rekomendasi production: Migrasi ke HttpOnly Cookie + Refresh Token rotation.
// Sementara: Token expiry pendek (15-30 menit) + monitoring aktif.

const TOKEN_KEY = 'sparepart_token';
const USER_KEY = 'sparepart_user';
const IS_DEV = process.env.NODE_ENV === 'development';

export interface User {
  id: string;
  full_name: string;
  phone: string;
  role: string;
}

/**
 * Ambil JWT token dari storage dengan validasi integritas.
 * Return null jika token tidak valid/corrupted.
 */
export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    
    // Validasi dasar: token harus string non-empty dan format JWT (3 bagian base64)
    if (!token || typeof token !== 'string' || token.split('.').length !== 3) {
      if (IS_DEV && token) {
        console.warn('[Auth] Invalid token structure detected. Clearing...');
      }
      clearAuth(); // Auto-clear corrupted token
      return null;
    }
    
    // Logging suspicious access di development (deteksi dini XSS)
    if (IS_DEV) {
      // Bisa tambahkan logic deteksi anomali di sini di masa depan
    }
    
    return token;
  } catch (err) {
    if (IS_DEV) {
      console.error('[Auth] Error reading token:', err);
    }
    return null;
  }
}

/** Simpan JWT token ke storage. */
export function setToken(token: string): void {
  if (typeof window === 'undefined') return;
  
  // Validasi sebelum simpan
  if (!token || typeof token !== 'string' || token.split('.').length !== 3) {
    if (IS_DEV) {
      console.warn('[Auth] Attempted to save invalid token. Blocked.');
    }
    return;
  }
  
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch (err) {
    if (IS_DEV) {
      console.error('[Auth] Failed to save token:', err);
    }
  }
}

/** Ambil data user dari storage dengan safe parsing. */
export function getUser(): User | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const userStr = localStorage.getItem(USER_KEY);
    if (!userStr) return null;
    
    const user = JSON.parse(userStr);
    
    // Validasi struktur minimal
    if (!user?.id || !user?.role) {
      if (IS_DEV) {
        console.warn('[Auth] Corrupted user data detected. Clearing...');
      }
      localStorage.removeItem(USER_KEY);
      return null;
    }
    
    return user as User;
  } catch {
    if (IS_DEV) {
      console.warn('[Auth] Failed to parse user data. Clearing...');
    }
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

/** Simpan data user ke storage. */
export function setUser(user: User): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (err) {
    if (IS_DEV) {
      console.error('[Auth] Failed to save user data:', err);
    }
  }
}

/** Hapus semua data auth dari storage. */
export function clearAuth(): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('sparepart_active_user'); // Legacy key cleanup
    sessionStorage.clear();
  } catch (err) {
    if (IS_DEV) {
      console.error('[Auth] Failed to clear auth data:', err);
    }
  }
}

/** Cek apakah user sudah login (token valid). */
export function isLoggedIn(): boolean {
  return !!getToken();
}

/** Cek apakah user adalah admin. */
export function isAdmin(): boolean {
  const user = getUser();
  return user?.role === 'admin';
}