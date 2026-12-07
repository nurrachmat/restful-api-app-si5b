# Pertemuan 2 — Routing, Layout, dan Mengambil Data

## Tujuan

Setelah pertemuan ini Anda mampu:

* Membuat beberapa halaman dengan **React Router**
* Membuat layout bersama (header dan menu) memakai `Outlet`
* Membungkus `fetch` menjadi fungsi `api()` dengan penanganan error yang seragam
* Membuat **custom hook** `useApi` agar logika loading/error/data tidak ditulis berulang

## 1. Single Page Application dan routing

Aplikasi React adalah **Single Page Application (SPA)**: browser hanya memuat satu `index.html`.
Saat pengguna pindah dari `/mahasiswa` ke `/prodi`, React Router mengganti komponen yang tampil
**tanpa memuat ulang halaman**.

| URL | Komponen |
|---|---|
| `/` | dialihkan ke `/mahasiswa` |
| `/mahasiswa` | `Mahasiswa` |
| `/prodi` | `ProdiPage` |
| lainnya | pesan "Halaman tidak ditemukan" |

Buat folder untuk komponen dan halaman:

```bash
mkdir src/components src/pages
```

## 2. Mengaktifkan router

Bungkus `App` dengan `BrowserRouter`:

**`src/main.jsx`**

```jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
```

## 3. Fungsi `api()`: satu pintu ke backend

Di pertemuan 1 kita menulis `fetch`, `res.ok`, dan `res.json()` langsung di komponen.
Bila ada 10 halaman, kode itu tertulis 10 kali. Kita pindahkan ke satu berkas.

Backend kita selalu mengirim error dalam bentuk:

```json
{ "message": "Data tidak valid", "detail": ["nama wajib diisi"] }
```

Maka `api()` cukup membaca `message` dan `detail`, lalu melemparnya sebagai error.

**`src/api.js`** (versi awal)

```js
// Pembungkus fetch untuk semua panggilan ke backend.
const BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(status, message, detail) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch hanya gagal bila server tidak bisa dihubungi sama sekali
    throw new ApiError(0, 'Tidak dapat terhubung ke server. Pastikan backend berjalan.');
  }

  // 204 No Content (mis. setelah DELETE) tidak punya body
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(res.status, data?.message || `Terjadi kesalahan (HTTP ${res.status})`, data?.detail);
  }
  return data;
}
```

Hal yang perlu diperhatikan:

* `import.meta.env.VITE_API_URL` dibaca dari berkas `.env` milik Vite. Bila kosong, dipakai `/api` (proxy).
  Ini berguna saat deploy di pertemuan 6.
* `fetch` **tidak** melempar error untuk status 400/404/500. Kita sendiri yang memeriksa `res.ok`.
* Kelas `ApiError` menyimpan `status` sehingga komponen bisa membedakan, misalnya, 401 dan 404.

## 4. Custom hook `useApi`

**Hook** adalah fungsi yang namanya diawali `use` dan boleh memanggil hook lain
(`useState`, `useEffect`). Kita gabungkan pola loading/error/data menjadi satu hook.

**`src/useApi.js`**

```js
import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

// Mengambil data GET dari backend; panggil reload() untuk memuat ulang.
export function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [versi, setVersi] = useState(0);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    api(path)
      .then((d) => { if (!batal) { setData(d); setError(null); } })
      .catch((e) => { if (!batal) setError(e); })
      .finally(() => { if (!batal) setLoading(false); });
    return () => { batal = true; };
  }, [path, versi]);

  const reload = useCallback(() => setVersi((v) => v + 1), []);
  return { data, error, loading, reload };
}
```

Penjelasan:

* **Dependensi `[path, versi]`**: efek dijalankan ulang setiap kali `path` berubah
  (mis. pindah halaman pagination) atau `versi` bertambah.
* **`reload()`** menaikkan `versi` sehingga data diambil ulang. Kita pakai setelah menyimpan data di pertemuan 5.
* **Fungsi pembersih `return () => { batal = true; }`** dijalankan sebelum efek berikutnya.
  Bila pengguna berpindah cepat dari halaman 1 ke 2, respons halaman 1 yang datang terlambat
  diabaikan, sehingga tabel tidak menampilkan data yang salah (*race condition*).

## 5. Komponen `ErrorBox`

Menampilkan pesan error beserta daftar `detail` bila ada.

**`src/components/ErrorBox.jsx`**

```jsx
export default function ErrorBox({ error }) {
  if (!error) return null;
  return (
    <div className="error" role="alert">
      <b>{error.message}</b>
      {Array.isArray(error.detail) && error.detail.length > 0 && (
        <ul>{error.detail.map((d) => <li key={d}>{d}</li>)}</ul>
      )}
    </div>
  );
}
```

Komponen yang mengembalikan `null` tidak menampilkan apa pun.

## 6. Layout dengan `Outlet`

Header dan menu sama di semua halaman. Kita buat sekali di komponen `Layout`;
isi halaman muncul di posisi `<Outlet />`.

**`src/components/Layout.jsx`** (versi awal)

```jsx
import { Link, NavLink, Outlet } from 'react-router';

const MENU = [
  { to: '/mahasiswa', label: 'Mahasiswa' },
  { to: '/prodi', label: 'Prodi' },
];

export default function Layout() {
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
        </div>
      </header>
      <main className="konten">
        <Outlet />
      </main>
    </div>
  );
}
```

* **`Link`** menggantikan `<a href>`. Klik `Link` tidak memuat ulang halaman.
* **`NavLink`** sama seperti `Link`, ditambah kelas `active` otomatis saat URL cocok.
  CSS kita memberi warna berbeda untuk `.menu a.active`.

## 7. Halaman Mahasiswa dan Prodi

Endpoint `GET /mahasiswa` mengembalikan objek dengan pagination:

```json
{ "data": [ { "_id": "...", "nim": "2301001", "nama": "Andi", "prodiId": { "kode": "SI", "nama": "..." }, "alamat": { "jalan": "...", "kota": "Palembang" } } ],
  "page": 1, "limit": 10, "total": 25, "totalPages": 3 }
```

**`src/pages/Mahasiswa.jsx`** (versi awal)

```jsx
import { useApi } from '../useApi.js';
import ErrorBox from '../components/ErrorBox.jsx';

export default function Mahasiswa() {
  const { data, error, loading } = useApi('/mahasiswa');
  const baris = data?.data ?? [];

  return (
    <section>
      <div className="judul-halaman">
        <h1>Mahasiswa</h1>
      </div>

      <ErrorBox error={error} />

      <div className="kartu tabel-wrap">
        <table>
          <thead>
            <tr>
              <th>NIM</th>
              <th>Nama</th>
              <th>Prodi</th>
              <th>Alamat</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((m) => (
              <tr key={m._id}>
                <td className="mono">{m.nim}</td>
                <td>{m.nama}</td>
                <td>{m.prodiId ? <span className="badge" title={m.prodiId.nama}>{m.prodiId.kode}</span> : '—'}</td>
                <td>{[m.alamat?.jalan, m.alamat?.kota].filter(Boolean).join(', ') || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <p className="kosong">Memuat…</p>}
        {!loading && !error && baris.length === 0 && <p className="kosong">Tidak ada mahasiswa yang cocok.</p>}
      </div>
    </section>
  );
}
```

`[jalan, kota].filter(Boolean).join(', ')` menggabungkan alamat sambil membuang bagian yang kosong.

**`src/pages/ProdiPage.jsx`** (sementara; diganti halaman generik di pertemuan 6)

```jsx
import { useApi } from '../useApi.js';
import ErrorBox from '../components/ErrorBox.jsx';

export default function ProdiPage() {
  const { data, error, loading } = useApi('/prodi');
  const baris = data ?? [];

  return (
    <section>
      <div className="judul-halaman"><h1>Program Studi</h1></div>
      <ErrorBox error={error} />
      <div className="kartu tabel-wrap">
        <table>
          <thead>
            <tr><th>Kode</th><th>Nama</th><th>Fakultas</th></tr>
          </thead>
          <tbody>
            {baris.map((p) => (
              <tr key={p._id}>
                <td><b>{p.kode}</b></td>
                <td>{p.nama}</td>
                <td>{p.fakultasId?.nama ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <p className="kosong">Memuat…</p>}
      </div>
    </section>
  );
}
```

## 8. Mendaftarkan rute

**`src/App.jsx`**

```jsx
import { Navigate, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import Mahasiswa from './pages/Mahasiswa.jsx';
import ProdiPage from './pages/ProdiPage.jsx';

export default function App() {
  return (
    <Routes>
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

* `<Route element={<Layout />}>` tanpa `path` disebut **layout route**: semua rute di dalamnya
  dirender di dalam `<Outlet />` milik `Layout`.
* `index` berarti rute untuk `/`. `Navigate` langsung mengalihkan ke `/mahasiswa`.
* `path="*"` menangkap semua URL yang tidak dikenal.

## Uji coba

1. Buka `http://localhost:5173`. Anda otomatis dialihkan ke `/mahasiswa` dan melihat 10 mahasiswa.
2. Klik menu **Prodi**. Halaman berganti tanpa memuat ulang (perhatikan tab Network: tidak ada permintaan dokumen baru).
3. Menu yang aktif tampil dengan warna berbeda.
4. Buka `http://localhost:5173/sembarang`. Muncul "Halaman tidak ditemukan".
5. Matikan backend dan muat ulang. `ErrorBox` menampilkan "Tidak dapat terhubung ke server".

## Latihan

1. Tambahkan rute dan halaman `/fakultas` yang menampilkan daftar fakultas, lalu tambahkan ke `MENU`.
2. Tampilkan jumlah total mahasiswa (`data.total`) di samping judul halaman.
3. Tambahkan rute `/tentang` berisi nama kelompok Anda. Rute ini tidak perlu masuk menu.

## Ringkasan

* `BrowserRouter`, `Routes`, dan `Route` memetakan URL ke komponen. `Link`/`NavLink` berpindah tanpa reload.
* Layout route + `Outlet` membuat kerangka halaman yang sama untuk semua rute.
* `api()` menyeragamkan pemanggilan backend; `useApi()` menyeragamkan loading/error/data.
