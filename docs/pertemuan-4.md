# Pertemuan 4 — Autentikasi dengan JWT

## Tujuan

Setelah pertemuan ini Anda mampu:

* Menjelaskan alur login berbasis token JWT antara React dan Express
* Menyimpan token di `localStorage` dan mengirimkannya di header `Authorization`
* Berbagi data pengguna ke seluruh komponen dengan **Context API**
* Menangani token kedaluwarsa (401) dengan logout otomatis
* Membuat halaman Masuk dan Daftar

## 1. Alur autentikasi

Backend kita sudah menyediakan tiga endpoint:

| Endpoint | Body | Respons |
|---|---|---|
| `POST /auth/register` | `{ username, password }` | `201 { id, username, role }` |
| `POST /auth/login` | `{ username, password }` | `200 { token }` |
| `GET /auth/me` | — (header `Authorization: Bearer <token>`) | `200 { id, username, role, berlakuSampai }` |

```
 React                                   Express
   │  POST /auth/login {username,password}  │
   │ ─────────────────────────────────────▶ │  cocokkan password (bcrypt)
   │ ◀───────────────────────────────────── │  { token }
   │  simpan token di localStorage          │
   │                                        │
   │  GET /auth/me                          │
   │  Authorization: Bearer eyJhbGci...     │
   │ ─────────────────────────────────────▶ │  verifyToken → req.user
   │ ◀───────────────────────────────────── │  { username, role }
   │                                        │
   │  POST /mahasiswa  + header Bearer      │
   │ ─────────────────────────────────────▶ │  verifyToken → hanyaRole('user','admin')
```

Backend **tidak** menyimpan sesi. Setiap permintaan membawa token sendiri, dan backend
memeriksa tanda tangannya dengan `JWT_SECRET`. Token berlaku selama `JWT_EXPIRES_IN` (bawaan 1 jam).

{% hint style="warning" %}
**Tentang `localStorage`.** Token di `localStorage` bisa dibaca oleh JavaScript mana pun yang
berjalan di halaman. Bila aplikasi punya celah XSS, token bisa dicuri. Alternatif yang lebih aman
adalah cookie `HttpOnly`, tetapi memerlukan perubahan di backend. Untuk materi ini kita memakai
`localStorage` karena paling sederhana. Jangan pernah menyisipkan HTML dari pengguna dengan
`dangerouslySetInnerHTML`.
{% endhint %}

## 2. Menambahkan token ke `api()`

Perbarui `src/api.js` menjadi versi lengkap berikut. Yang baru:

* `tokenStore` untuk membaca, menyimpan, dan menghapus token. Akses `localStorage` dibungkus
  `try/catch` karena bisa gagal (mis. mode privat di sebagian browser).
* Header `Authorization: Bearer <token>` ditambahkan otomatis bila token ada.
* Bila backend membalas **401** padahal kita mengirim token, artinya token kedaluwarsa atau tidak valid.
  `api()` memanggil `onUnauthorized()`, yang nanti diisi fungsi logout.

**`src/api.js`** (versi lengkap)

```js
// Pembungkus fetch untuk semua panggilan ke backend.
const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'token';

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t) => { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* abaikan */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* abaikan */ } },
};

// Dipanggil saat token ditolak server (kedaluwarsa / tidak valid)
let onUnauthorized = () => {};
export function setOnUnauthorized(fn) {
  onUnauthorized = fn;
}

export class ApiError extends Error {
  constructor(status, message, detail) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get();
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Tidak dapat terhubung ke server. Pastikan backend berjalan.');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(res.status, data?.message || `Terjadi kesalahan (HTTP ${res.status})`, data?.detail);
  }
  return data;
}

// Menyusun query string dan membuang nilai kosong
export function qs(params) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') s.set(k, v);
  }
  const str = s.toString();
  return str ? `?${str}` : '';
}
```

## 3. Context: data pengguna untuk semua komponen

Header perlu tahu nama pengguna, halaman Mahasiswa perlu tahu perannya, dan halaman Login perlu
fungsi `login()`. Mengirim data ini lewat props dari `App` ke setiap komponen akan merepotkan
(*prop drilling*). **Context** menyediakan data yang bisa diambil komponen mana pun dengan `useContext`.

```
<AuthProvider>            ← menyimpan user, login(), logout()
  <App>
    <Layout>              ← useAuth() → user.username
      <Mahasiswa />       ← useAuth() → punyaRole('admin')
```

**`src/auth.jsx`**

```jsx
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setOnUnauthorized, tokenStore } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const muatProfil = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      return;
    }
    try {
      setUser(await api('/auth/me'));
    } catch {
      logout();
    }
  }, [logout]);

  useEffect(() => {
    setOnUnauthorized(logout);
    muatProfil().finally(() => setLoading(false));
  }, [logout, muatProfil]);

  const login = async (username, password) => {
    const { token } = await api('/auth/login', { method: 'POST', body: { username, password } });
    tokenStore.set(token);
    await muatProfil();
  };

  const register = async (username, password) => {
    await api('/auth/register', { method: 'POST', body: { username, password } });
    await login(username, password);
  };

  // Apakah pengguna saat ini memiliki salah satu peran yang diminta
  const punyaRole = (...roles) => !!user && roles.includes(user.role);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, punyaRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
```

Penjelasan:

* **Saat aplikasi dibuka**, `useEffect` memanggil `muatProfil()`. Bila ada token tersimpan,
  data pengguna diambil dari `/auth/me`. Dengan begitu pengguna tetap masuk setelah refresh.
* **Mengapa tidak membaca isi token langsung?** Isi JWT memang bisa didekode di browser, tetapi
  frontend tidak bisa memastikan token itu asli. `/auth/me` membuat backend yang memeriksanya.
* **`useCallback`** menjaga agar fungsi `logout` dan `muatProfil` tidak dibuat ulang di setiap
  render, sehingga `useEffect` tidak berjalan berulang-ulang.
* **`register` langsung memanggil `login`** agar pengguna tidak perlu mengetik ulang.
* **`punyaRole('user', 'admin')`** dipakai di pertemuan berikutnya untuk menampilkan atau menyembunyikan tombol.

Pasang provider di `main.jsx`. `AuthProvider` berada di dalam `BrowserRouter` agar
komponen di dalamnya tetap bisa memakai hook router.

**`src/main.jsx`**

```jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { AuthProvider } from './auth.jsx';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
```

## 4. Halaman Masuk dan Daftar

Kedua halaman hampir sama, jadi kita buat satu komponen `AuthForm` dengan props `mode`.

**`src/pages/AuthForm.jsx`**

```jsx
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth.jsx';
import ErrorBox from '../components/ErrorBox.jsx';

// Formulir bersama untuk halaman Masuk dan Daftar
export default function AuthForm({ mode }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const daftar = mode === 'register';
  const tujuan = location.state?.from || '/mahasiswa';
  if (user) return <Navigate to={tujuan} replace />;

  const kirim = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await (daftar ? register : login)(username, password);
      navigate(tujuan, { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="kartu auth" onSubmit={kirim}>
        <h1>{daftar ? 'Daftar akun' : 'Masuk'}</h1>
        <p className="redup">Sistem Akademik</p>
        <ErrorBox error={error} />
        <label className="field">
          <span>Username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} autoFocus />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={daftar ? 'new-password' : 'current-password'}
            required
            minLength={daftar ? 8 : undefined}
          />
          {daftar && <small className="redup">Minimal 8 karakter</small>}
        </label>
        <button className="btn utama lebar" disabled={busy}>
          {busy ? 'Memproses…' : daftar ? 'Daftar' : 'Masuk'}
        </button>
        <p className="redup tengah">
          {daftar ? <>Sudah punya akun? <Link to="/login">Masuk</Link></> : <>Belum punya akun? <Link to="/register">Daftar</Link></>}
          {' · '}<Link to="/mahasiswa">Lihat data tanpa masuk</Link>
        </p>
      </form>
    </div>
  );
}
```

Hal penting:

* **`busy`** menonaktifkan tombol selama permintaan berjalan, sehingga formulir tidak terkirim dua kali.
* **Validasi di browser** (`required`, `minLength`) memberi umpan balik cepat, tetapi **bukan pengganti**
  validasi backend. Siapa pun bisa mengirim permintaan langsung lewat Postman.
* **`useNavigate()`** memindahkan halaman dari kode, misalnya setelah berhasil masuk.
* **`location.state?.from`** menyimpan halaman asal, sehingga setelah masuk pengguna kembali ke sana.
* Bila sudah masuk, halaman ini langsung mengalihkan dengan `<Navigate>`.

**`src/pages/Login.jsx`**

```jsx
import AuthForm from './AuthForm.jsx';

export default function Login() {
  return <AuthForm mode="login" />;
}
```

**`src/pages/Register.jsx`**

```jsx
import AuthForm from './AuthForm.jsx';

export default function Register() {
  return <AuthForm mode="register" />;
}
```

Daftarkan rutenya **di luar** `Layout`, agar halaman masuk tampil tanpa header:

**`src/App.jsx`**

```jsx
import { Navigate, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Mahasiswa from './pages/Mahasiswa.jsx';
import ProdiPage from './pages/ProdiPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/mahasiswa" replace />} />
        <Route path="/mahasiswa" element={<Mahasiswa />} />
        <Route path="/prodi" element={<ProdiPage />} />
        <Route path="*" element={<p className="kosong">Halaman tidak ditemukan.</p>} />
      </Route>
    </Routes>
  );
}
```

## 5. Menampilkan pengguna di header

**`src/components/Layout.jsx`**

```jsx
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth.jsx';

const MENU = [
  { to: '/mahasiswa', label: 'Mahasiswa' },
  { to: '/prodi', label: 'Prodi' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">Sistem Akademik</Link>
          <nav className="menu">
            {MENU.map((m) => (
              <NavLink key={m.to} to={m.to}>{m.label}</NavLink>
            ))}
          </nav>
          <div className="akun">
            {user ? (
              <>
                <span className="nama-user">
                  {user.username} <span className={`badge role-${user.role}`}>{user.role}</span>
                </span>
                <button className="btn tipis" onClick={() => { logout(); navigate('/login'); }}>
                  Keluar
                </button>
              </>
            ) : (
              <Link className="btn" to="/login">Masuk</Link>
            )}
          </div>
        </div>
      </header>
      <main className="konten">
        <Outlet />
      </main>
    </div>
  );
}
```

## 6. Pengayaan: halaman yang wajib login

Di aplikasi kita semua orang boleh **melihat** data, jadi tidak ada halaman yang dikunci.
Bila suatu saat ada halaman khusus (misalnya `/profil`), buat komponen pembungkus:

```jsx
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth.jsx';

export function WajibLogin({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="kosong">Memuat…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

// Pemakaian:
// <Route path="/profil" element={<WajibLogin><Profil /></WajibLogin>} />
```

Ingat: menyembunyikan halaman di frontend hanya soal **tampilan**. Keamanan sebenarnya tetap
dijaga oleh `verifyToken` dan `hanyaRole` di backend.

## Uji coba

1. Klik **Masuk**, isi password salah. Muncul "Username atau password salah" dari backend.
2. Masuk sebagai `admin`. Header menampilkan nama dan lencana `admin`.
3. Buka DevTools → **Application** → **Local Storage**. Ada kunci `token`.
4. Tekan F5. Anda tetap masuk.
5. Klik **Keluar**. Token terhapus dan Anda diarahkan ke halaman Masuk.
6. Buka `/register`, daftarkan akun baru dengan password 5 karakter. Browser menolak sebelum terkirim.
7. **Uji token kedaluwarsa:** ubah `JWT_EXPIRES_IN=30s` di `.env` backend, jalankan ulang backend,
   masuk, tunggu 30 detik, lalu muat ulang. Anda otomatis keluar. Kembalikan nilainya setelah selesai.

## Latihan

1. Tampilkan kapan token berakhir (`user.berlakuSampai`) sebagai *tooltip* (`title`) pada nama pengguna.
2. Tambahkan konfirmasi password di halaman Daftar. Tampilkan error bila keduanya tidak sama, tanpa memanggil backend.
3. Buat halaman `/profil` yang dibungkus `WajibLogin` dan menampilkan data dari `useAuth().user`.

## Ringkasan

* Login menghasilkan token; token dikirim di header `Authorization: Bearer …` pada setiap permintaan.
* Context API membagikan `user`, `login`, dan `logout` ke seluruh aplikasi tanpa prop drilling.
* Respons 401 untuk permintaan bertoken berarti token tidak berlaku lagi, jadi pengguna dikeluarkan otomatis.
* Pembatasan di frontend hanya untuk kenyamanan; backend tetap penjaga utama.
