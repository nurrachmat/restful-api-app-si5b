# Pertemuan 1 — Mengenal React dan Vite

## Tujuan

Setelah pertemuan ini Anda mampu:

* Menjelaskan peran frontend dan backend dalam arsitektur RESTful
* Membuat proyek React baru dengan Vite
* Menulis komponen dengan JSX dan mengirim data lewat props
* Menyimpan data dengan `useState` dan mengambil data dari API dengan `useEffect`

## 1. Frontend dan backend

Backend yang sudah kita buat hanya mengembalikan **JSON**. Pengguna biasa tidak membaca JSON;
mereka butuh tabel, tombol, dan formulir. Itulah tugas frontend.

```
┌──────────────────────┐   HTTP (fetch)    ┌──────────────────────┐
│  Browser             │ ───────────────▶  │  Express (port 3000) │
│  React (port 5173)   │ ◀───────────────  │  + MongoDB           │
│  menampilkan UI      │      JSON         │  menyimpan data      │
└──────────────────────┘                   └──────────────────────┘
```

**React** adalah library untuk membangun UI dari potongan kecil bernama **komponen**.
Ketika data (state) berubah, React menggambar ulang bagian yang berubah saja.

**Vite** adalah alat pengembangan: menjalankan server lokal dengan *hot reload*
dan membundel kode untuk produksi.

## 2. Membuat proyek

Dari folder utama repositori (sejajar `app.js`):

```bash
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install react-router
```

Bila ditanya pertanyaan tambahan, pilih jawaban bawaan (tekan Enter). Pustaka `react-router`
dipasang sekarang dan baru dipakai di pertemuan 2.

Bersihkan berkas contoh yang tidak kita pakai:

```bash
rm -r src/assets public src/App.css
```

Jalankan:

```bash
npm run dev
```

Buka `http://localhost:5173`. Halaman masih error karena `App.css` sudah dihapus; kita perbaiki sebentar lagi.

### Mengenal isi proyek

| Berkas | Fungsi |
|---|---|
| `index.html` | Satu-satunya halaman HTML. React "menempel" ke `<div id="root">` |
| `src/main.jsx` | Titik masuk: merender komponen `App` ke `#root` |
| `src/App.jsx` | Komponen utama |
| `vite.config.js` | Pengaturan Vite |
| `package.json` | Daftar dependensi dan skrip (`dev`, `build`, `preview`) |

Ganti judul halaman di `index.html`:

**`index.html`**

```html
<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sistem Akademik</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

## 3. Menghubungkan ke backend lewat proxy

Frontend berjalan di port **5173**, backend di port **3000**. Browser menganggap keduanya
*origin* berbeda, sehingga permintaan bisa terblokir aturan **CORS**. Solusi termudah saat
pengembangan: Vite meneruskan (proxy) semua permintaan berawalan `/api` ke backend.

```
fetch('/api/prodi')  ──▶  Vite :5173  ──▶  http://localhost:3000/prodi
```

**`vite.config.js`**

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Permintaan ke /api/* diteruskan ke backend Express (default http://localhost:3000),
// sehingga browser tidak perlu melewati CORS selama pengembangan.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.BACKEND_URL || 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
```

`rewrite` membuang awalan `/api`, sehingga `/api/prodi` sampai di backend sebagai `/prodi`.
Setiap kali `vite.config.js` diubah, hentikan (`Ctrl+C`) lalu jalankan ulang `npm run dev`.

## 4. Gaya tampilan

Agar kita fokus pada React, seluruh CSS disiapkan sekaligus. Ganti isi `src/index.css`
dengan kode berikut. CSS ini memakai variabel warna (`--primary`, `--surface`, dan lainnya)
dan otomatis mendukung mode gelap.

<details>
<summary><b>src/index.css</b> (klik untuk membuka)</summary>

```css
:root {
  --bg: #f5f6f8;
  --surface: #ffffff;
  --text: #1d2330;
  --muted: #667085;
  --border: #e3e6eb;
  --primary: #2f5bd3;
  --primary-text: #ffffff;
  --danger: #c0392b;
  --danger-bg: #fdecea;
  --badge-bg: #e8eefc;
  --badge-text: #2a4fb5;
  --row-hover: #f8f9fb;
  --radius: 10px;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #12151b;
    --surface: #1b1f27;
    --text: #e6e8ec;
    --muted: #98a2b3;
    --border: #2c323d;
    --primary: #5b82ec;
    --primary-text: #0d1220;
    --danger: #f08277;
    --danger-bg: #3a1d1a;
    --badge-bg: #23304f;
    --badge-text: #a9c0ff;
    --row-hover: #20252e;
    color-scheme: dark;
  }
}

* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font: 15px/1.5 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}
a { color: var(--primary); }
h1 { font-size: 1.5rem; margin: 0; }
h2 { font-size: 1.2rem; margin: 0 0 16px; }

/* ---------- Kerangka ---------- */
.topbar { background: var(--surface); border-bottom: 1px solid var(--border); }
.topbar-inner {
  max-width: 1100px; margin: 0 auto; padding: 10px 16px;
  display: flex; align-items: center; gap: 20px; flex-wrap: wrap;
}
.brand { font-weight: 700; color: var(--text); text-decoration: none; }
.menu { display: flex; gap: 4px; flex-wrap: wrap; flex: 1; }
.menu a {
  padding: 6px 12px; border-radius: 8px; color: var(--muted); text-decoration: none;
}
.menu a:hover { background: var(--row-hover); color: var(--text); }
.menu a.active { background: var(--badge-bg); color: var(--badge-text); font-weight: 600; }
.akun { display: flex; align-items: center; gap: 10px; }
.konten { max-width: 1100px; margin: 0 auto; padding: 24px 16px 48px; }
.judul-halaman {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; flex-wrap: wrap; margin-bottom: 16px;
}

/* ---------- Kartu & tabel ---------- */
.kartu { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); }
.tabel-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: 10px 14px; text-align: left; border-bottom: 1px solid var(--border); }
th { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); font-weight: 600; }
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: var(--row-hover); }
.kanan { text-align: right; }
.nowrap { white-space: nowrap; }
.mono { font-variant-numeric: tabular-nums; font-family: ui-monospace, Consolas, monospace; }
.kosong { padding: 24px; text-align: center; color: var(--muted); margin: 0; }
.redup { color: var(--muted); }
.tengah { text-align: center; }

.badge {
  display: inline-block; padding: 1px 8px; border-radius: 999px;
  background: var(--badge-bg); color: var(--badge-text); font-size: 0.8rem; font-weight: 600;
}
.badge.role-admin { background: var(--danger-bg); color: var(--danger); }

/* ---------- Tombol ---------- */
.btn {
  display: inline-block; border: 1px solid var(--primary); background: var(--surface);
  color: var(--primary); padding: 7px 14px; border-radius: 8px; font: inherit;
  cursor: pointer; text-decoration: none;
}
.btn:hover { filter: brightness(0.96); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn.utama { background: var(--primary); color: var(--primary-text); }
.btn.tipis { border-color: var(--border); color: var(--text); }
.btn.bahaya { border-color: var(--danger); color: var(--danger); }
.btn.kecil { padding: 3px 10px; font-size: 0.85rem; }
.btn.lebar { width: 100%; }

/* ---------- Formulir ---------- */
.field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 14px; font-size: 0.9rem; }
.field > span { font-weight: 600; }
.wajib { color: var(--danger); font-style: normal; }
input, select {
  font: inherit; padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px;
  background: var(--surface); color: var(--text); width: 100%;
}
input:focus, select:focus { outline: 2px solid var(--primary); outline-offset: -1px; }

.filter {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 0 12px; margin-bottom: 8px;
}

.error {
  background: var(--danger-bg); color: var(--danger); border-radius: 8px;
  padding: 10px 14px; margin-bottom: 14px;
}
.error ul { margin: 6px 0 0; padding-left: 20px; }

/* ---------- Dialog ---------- */
.dialog {
  border: 1px solid var(--border); border-radius: var(--radius); padding: 24px;
  width: min(460px, calc(100vw - 32px)); background: var(--surface); color: var(--text);
}
.dialog::backdrop { background: rgb(0 0 0 / 0.45); }
.aksi-dialog { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }

/* ---------- Pagination ---------- */
.pagination {
  display: flex; justify-content: space-between; align-items: center;
  gap: 12px; flex-wrap: wrap; margin-top: 14px;
}
.pagination-tombol { display: flex; align-items: center; gap: 10px; }

/* ---------- Halaman masuk ---------- */
.auth-wrap { min-height: 100vh; display: grid; place-items: center; padding: 16px; }
.auth { width: min(380px, 100%); padding: 28px; }
.auth h1 { margin-bottom: 2px; }
```

</details>

Ganti juga `src/main.jsx`:

**`src/main.jsx`**

```jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

`StrictMode` membantu menemukan kesalahan selama pengembangan. Salah satu efeknya,
`useEffect` dijalankan **dua kali** saat pengembangan. Ini normal dan tidak terjadi di produksi.

## 5. Komponen pertama dan JSX

Komponen adalah **fungsi yang mengembalikan JSX**. JSX mirip HTML, tetapi:

* `class` ditulis `className`
* Ekspresi JavaScript ditulis dalam kurung kurawal: `{nama}`, `{1 + 2}`
* Komponen harus mengembalikan **satu** elemen induk (atau fragmen `<>...</>`)
* Nama komponen diawali huruf kapital: `<TabelProdi />`

**`src/App.jsx`** (versi awal)

```jsx
const prodi = [
  { _id: '1', kode: 'SI', nama: 'Sistem Informasi' },
  { _id: '2', kode: 'TI', nama: 'Teknik Informatika' },
];

export default function App() {
  return (
    <main className="konten">
      <h1>Program Studi</h1>
      <p className="redup">Ada {prodi.length} prodi.</p>
      <ul>
        {prodi.map((p) => (
          <li key={p._id}>{p.kode} — {p.nama}</li>
        ))}
      </ul>
    </main>
  );
}
```

Perhatikan `prodi.map(...)`: untuk menampilkan daftar, ubah setiap data menjadi elemen JSX.
Setiap elemen hasil `map` wajib punya `key` yang **unik dan stabil**, di sini `_id` dari MongoDB.
React memakai `key` untuk mengetahui baris mana yang berubah.

## 6. Props: mengirim data ke komponen lain

Pisahkan tabel menjadi komponen tersendiri. Data dikirim lewat **props**, seperti atribut HTML.

```jsx
function TabelProdi({ data }) {
  return (
    <div className="kartu tabel-wrap">
      <table>
        <thead>
          <tr><th>Kode</th><th>Nama</th></tr>
        </thead>
        <tbody>
          {data.map((p) => (
            <tr key={p._id}>
              <td><b>{p.kode}</b></td>
              <td>{p.nama}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  return (
    <main className="konten">
      <h1>Program Studi</h1>
      <TabelProdi data={prodi} />
    </main>
  );
}
```

`{ data }` pada parameter adalah *destructuring* dari objek `props`.
Props bersifat **hanya-baca**: komponen anak tidak boleh mengubahnya.

## 7. State dan efek: mengambil data dari API

Data contoh di atas masih ditulis manual. Sekarang ambil dari backend.

* **`useState`** menyimpan data yang bisa berubah. Saat diubah lewat fungsi setter, komponen digambar ulang.
* **`useEffect`** menjalankan kode *setelah* komponen tampil, misalnya memanggil API.
  Array kedua (`[]`) berisi *dependensi*; array kosong berarti "jalankan sekali saat pertama tampil".

**`src/App.jsx`**

```jsx
import { useEffect, useState } from 'react';

function TabelProdi({ data }) {
  return (
    <div className="kartu tabel-wrap">
      <table>
        <thead>
          <tr><th>Kode</th><th>Nama</th><th>Fakultas</th></tr>
        </thead>
        <tbody>
          {data.map((p) => (
            <tr key={p._id}>
              <td><b>{p.kode}</b></td>
              <td>{p.nama}</td>
              <td>{p.fakultasId?.nama ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [prodi, setProdi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/prodi')
      .then((res) => {
        if (!res.ok) throw new Error(`Gagal memuat (HTTP ${res.status})`);
        return res.json();
      })
      .then((data) => setProdi(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="konten">
      <h1>Program Studi</h1>
      {loading && <p className="redup">Memuat…</p>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && <TabelProdi data={prodi} />}
    </main>
  );
}
```

Pola **`kondisi && <Elemen />`** menampilkan elemen hanya bila kondisi benar.
`p.fakultasId?.nama ?? '—'` memakai *optional chaining* (`?.`): bila `fakultasId` kosong,
hasilnya `undefined` dan diganti tanda `—` oleh `??`.

Setiap tampilan bergantung pada tiga state: **loading**, **error**, dan **data**.
Pola ini akan kita pakai di semua halaman, dan di pertemuan 2 dibungkus menjadi *custom hook*.

## Uji coba

1. Pastikan backend menyala (`npm run dev` di folder utama).
2. Buka `http://localhost:5173`. Tabel berisi 3 prodi beserta fakultasnya.
3. Matikan backend lalu muat ulang halaman. Muncul pesan error berwarna merah.
4. Buka tab **Network** di DevTools. Permintaan menuju `/api/prodi`, bukan `localhost:3000`.
5. Buka tab **Components** (React DevTools), pilih `App`, dan lihat isi state `prodi`.

## Latihan

1. Tambahkan kolom nomor urut (1, 2, 3, …) memakai parameter kedua `map((p, i) => ...)`.
2. Buat komponen `JudulHalaman` yang menerima props `judul` dan `jumlah`,
   lalu tampilkan sebagai "Program Studi (3)".
3. Ubah `App` agar mengambil data `/api/fakultas` dan menampilkannya dalam tabel kedua.

## Ringkasan

* Komponen = fungsi yang mengembalikan JSX. Data mengalir dari induk ke anak lewat props.
* `useState` menyimpan data; mengubahnya memicu render ulang.
* `useEffect(fn, [])` dipakai untuk mengambil data sekali saat komponen tampil.
* Proxy Vite meneruskan `/api/*` ke backend sehingga tidak perlu berurusan dengan CORS saat pengembangan.
