# Pertemuan 6 — Halaman Generik, Relasi, dan Deploy

## Tujuan

Setelah pertemuan ini Anda mampu:

* Membuat satu komponen halaman CRUD yang dikendalikan oleh **konfigurasi**
* Menampilkan dan mengisi data yang berelasi (prodi → fakultas, dosen → prodi)
* Menangani penolakan hapus karena data masih dipakai (409)
* Membangun aplikasi untuk produksi dan menghubungkannya ke backend yang di-deploy

## 1. Masalah: kode yang berulang

Halaman prodi, fakultas, dan dosen punya pola yang sama: tabel, tombol tambah, ubah, hapus, dan dialog.
Yang berbeda hanya:

| | Prodi | Fakultas | Dosen |
|---|---|---|---|
| Endpoint | `/prodi` | `/fakultas` | `/dosen` |
| Field formulir | kode, nama, fakultas | nama | nama, nip, prodi |
| Kolom tabel | Kode, Nama, Fakultas | Nama | NIP, Nama, Prodi |

Daripada menulis tiga halaman hampir identik, kita tulis **satu** komponen `ResourcePage`
dan **tiga konfigurasi**. Menambah modul baru cukup dengan menambah satu konfigurasi.

## 2. Relasi di backend

Sebelum menulis frontend, pahami relasi yang sudah ada di model:

```
Fakultas ◀── Prodi.fakultasId
Prodi    ◀── Mahasiswa.prodiId
Prodi    ◀── Dosen.prodiId
```

Aturan yang dijaga backend:

* Membuat prodi wajib menyertakan `fakultasId` yang ada. Bila tidak, respons 400 `fakultasId tidak ditemukan`.
* `GET /prodi` mengembalikan `fakultasId` yang sudah di-*populate*: `{ _id, nama }`.
* Fakultas yang masih punya prodi **tidak bisa dihapus** (409). Begitu juga prodi yang masih dipakai mahasiswa atau dosen.
* Hanya `admin` yang boleh menambah, mengubah, dan menghapus prodi, fakultas, dan dosen.

## 3. Berkas konfigurasi

Setiap konfigurasi berisi endpoint, judul, peran yang boleh menulis, daftar field formulir, dan daftar kolom tabel.
Kolom memakai fungsi `render(baris)` sehingga bebas menampilkan apa pun, termasuk data relasi
(`r.fakultasId?.nama`).

Berkas ini berekstensi `.jsx` karena fungsi `render` mengembalikan JSX (`<b>…</b>`).

**`src/resources.jsx`**

```jsx
// Konfigurasi halaman CRUD sederhana (prodi, fakultas, dosen).
// Setiap field: name, label, type ('text' | 'select'), required, options (untuk select).
const idRef = (v) => (v && typeof v === 'object' ? v._id : v ?? '');

export const resources = [
  {
    path: '/prodi',
    title: 'Program Studi',
    single: 'Prodi',
    endpoint: '/prodi',
    writeRoles: ['admin'],
    fields: [
      { name: 'kode', label: 'Kode', required: true, placeholder: 'SI' },
      { name: 'nama', label: 'Nama', required: true, placeholder: 'Sistem Informasi' },
      {
        name: 'fakultasId',
        label: 'Fakultas',
        type: 'select',
        required: true,
        optionsFrom: '/fakultas',
        optionLabel: (f) => f.nama,
        fromItem: (item) => idRef(item.fakultasId),
      },
    ],
    columns: [
      { label: 'Kode', render: (r) => <b>{r.kode}</b> },
      { label: 'Nama', render: (r) => r.nama },
      { label: 'Fakultas', render: (r) => r.fakultasId?.nama ?? '—' },
    ],
  },
  {
    path: '/fakultas',
    title: 'Fakultas',
    single: 'Fakultas',
    endpoint: '/fakultas',
    writeRoles: ['admin'],
    fields: [{ name: 'nama', label: 'Nama', required: true, placeholder: 'Fakultas Ilmu Komputer' }],
    columns: [{ label: 'Nama', render: (r) => r.nama }],
  },
  {
    path: '/dosen',
    title: 'Dosen',
    single: 'Dosen',
    endpoint: '/dosen',
    writeRoles: ['admin'],
    fields: [
      { name: 'nama', label: 'Nama', required: true, placeholder: 'Ahmad, M.Kom.' },
      { name: 'nip', label: 'NIP', required: true },
      {
        name: 'prodiId',
        label: 'Prodi',
        type: 'select',
        required: true,
        optionsFrom: '/prodi',
        optionLabel: (p) => `${p.kode} — ${p.nama}`,
        fromItem: (item) => idRef(item.prodiId),
      },
    ],
    columns: [
      { label: 'NIP', render: (r) => r.nip },
      { label: 'Nama', render: (r) => r.nama },
      { label: 'Prodi', render: (r) => r.prodiId?.kode ?? '—' },
    ],
  },
];
```

`idRef` dan `fromItem` menangani perbedaan bentuk data yang sama dengan pertemuan 5: respons backend
berisi objek hasil populate (`{ _id, nama }`), tetapi formulir hanya butuh `_id`-nya.

## 4. Komponen `ResourcePage`

Isinya hampir sama dengan halaman Mahasiswa, tetapi semua bagian yang spesifik diambil dari `config`.

**`src/pages/ResourcePage.jsx`**

```jsx
import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useApi } from '../useApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import FormDialog from '../components/FormDialog.jsx';

// Halaman daftar + tambah/ubah/hapus berdasarkan konfigurasi di resources.jsx
export default function ResourcePage({ config }) {
  const { punyaRole } = useAuth();
  const { data, error, loading, reload } = useApi(config.endpoint);
  const [form, setForm] = useState(null); // null | { item?: object }
  const [aksiError, setAksiError] = useState(null);

  const bolehTulis = punyaRole(...config.writeRoles);
  const baris = Array.isArray(data) ? data : [];

  const nilaiAwal = (item) =>
    Object.fromEntries(config.fields.map((f) => [
      f.name,
      item ? (f.fromItem ? f.fromItem(item) : item[f.name] ?? '') : '',
    ]));

  const simpan = async (values) => {
    const item = form.item;
    await api(item ? `${config.endpoint}/${item._id}` : config.endpoint, {
      method: item ? 'PUT' : 'POST',
      body: values,
    });
    setForm(null);
    reload();
  };

  const hapus = async (item) => {
    if (!window.confirm(`Hapus ${config.single.toLowerCase()} ini?`)) return;
    setAksiError(null);
    try {
      await api(`${config.endpoint}/${item._id}`, { method: 'DELETE' });
      reload();
    } catch (err) {
      setAksiError(err);
    }
  };

  return (
    <section>
      <div className="judul-halaman">
        <h1>{config.title}</h1>
        {bolehTulis && (
          <button className="btn utama" onClick={() => setForm({})}>+ Tambah {config.single}</button>
        )}
      </div>

      <ErrorBox error={error || aksiError} />

      <div className="kartu tabel-wrap">
        <table>
          <thead>
            <tr>
              {config.columns.map((c) => <th key={c.label}>{c.label}</th>)}
              {bolehTulis && <th className="kanan">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {baris.map((r) => (
              <tr key={r._id}>
                {config.columns.map((c) => <td key={c.label}>{c.render(r)}</td>)}
                {bolehTulis && (
                  <td className="kanan nowrap">
                    <button className="btn tipis kecil" onClick={() => setForm({ item: r })}>Ubah</button>{' '}
                    <button className="btn bahaya kecil" onClick={() => hapus(r)}>Hapus</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <p className="kosong">Memuat…</p>}
        {!loading && !error && baris.length === 0 && <p className="kosong">Belum ada data.</p>}
      </div>

      {form && (
        <FormDialog
          title={form.item ? `Ubah ${config.single}` : `Tambah ${config.single}`}
          fields={config.fields}
          initial={nilaiAwal(form.item)}
          onSubmit={simpan}
          onClose={() => setForm(null)}
        />
      )}
    </section>
  );
}
```

`nilaiAwal(item)` membuat objek nilai formulir dari konfigurasi field. Bila `item` kosong (tambah),
semua nilai berisi string kosong.

## 5. Mendaftarkan rute dari konfigurasi

Hapus `src/pages/ProdiPage.jsx` dari pertemuan 2, lalu perbarui `App.jsx`:

**`src/App.jsx`** (versi akhir)

```jsx
import { Navigate, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Mahasiswa from './pages/Mahasiswa.jsx';
import ResourcePage from './pages/ResourcePage.jsx';
import { resources } from './resources.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/mahasiswa" replace />} />
        <Route path="/mahasiswa" element={<Mahasiswa />} />
        {resources.map((r) => (
          <Route key={r.path} path={r.path} element={<ResourcePage key={r.path} config={r} />} />
        ))}
        <Route path="*" element={<p className="kosong">Halaman tidak ditemukan.</p>} />
      </Route>
    </Routes>
  );
}
```

Perhatikan dua `key`:

* `key={r.path}` pada `<Route>` diperlukan karena rute dibuat dari `map`.
* `key={r.path}` pada `<ResourcePage>` memaksa React membuat komponen **baru** saat pindah dari
  `/prodi` ke `/dosen`. Tanpa ini, React memakai ulang komponen yang sama dan state lama
  (misalnya dialog yang sedang terbuka) bisa terbawa ke halaman lain.

Tambahkan menu baru di `Layout`:

**`src/components/Layout.jsx`** (ubah konstanta `MENU`)

```jsx
const MENU = [
  { to: '/mahasiswa', label: 'Mahasiswa' },
  { to: '/prodi', label: 'Prodi' },
  { to: '/fakultas', label: 'Fakultas' },
  { to: '/dosen', label: 'Dosen' },
];
```

## 6. Uji coba fitur

Masuk sebagai `admin`, lalu:

1. **Fakultas**: tambah "Fakultas Teknik".
2. **Prodi**: tambah prodi `TS` / "Teknik Sipil". Pilihan fakultas otomatis berisi "Fakultas Teknik".
   Kolom Fakultas di tabel langsung terisi.
3. **Dosen**: tambah dosen untuk prodi `TS`.
4. Coba hapus **prodi TS**. Muncul "Prodi masih dipakai oleh 0 mahasiswa dan 1 dosen" (409).
5. Hapus dosen tersebut, lalu hapus prodi TS. Berhasil.
6. Coba hapus **Fakultas Ilmu Komputer dan Rekayasa**. Ditolak karena masih punya prodi.
7. Masuk sebagai `user`. Di halaman Prodi, Fakultas, dan Dosen tidak ada tombol tambah, ubah, atau hapus.

## 7. Build untuk produksi

Selama pengembangan, Vite menyajikan kode apa adanya agar cepat. Untuk produksi, kode dibundel,
diperkecil, dan diberi nama berkas unik:

```bash
npm run build      # hasil di folder dist/
npm run preview    # mencoba hasil build di http://localhost:4173
```

Folder `dist/` berisi HTML, CSS, dan JavaScript statis yang bisa diunggah ke layanan hosting statis apa pun.

### Menghubungkan ke backend yang di-deploy

Proxy `/api` hanya ada di server pengembangan Vite. Di produksi, frontend harus tahu alamat backend.
Buat berkas `.env.production` di folder `frontend/`:

```ini
VITE_API_URL=https://api-akademik.contoh.ac.id
```

Variabel berawalan `VITE_` dimasukkan ke kode saat **build**, jadi jalankan ulang `npm run build` setiap kali nilainya berubah.

{% hint style="danger" %}
Semua variabel `VITE_*` ikut terbawa ke kode yang bisa dibaca siapa pun di browser.
Jangan pernah menaruh rahasia (`JWT_SECRET`, password database, API key privat) di sini.
{% endhint %}

Di sisi backend, izinkan alamat frontend lewat CORS di `.env` backend:

```ini
CORS_ORIGIN=https://akademik.contoh.ac.id
```

### Rute SPA di hosting

Bila pengguna membuka `https://akademik.contoh.ac.id/prodi` secara langsung atau menekan F5,
server hosting mencari berkas `/prodi` yang tidak ada dan mengembalikan 404. Server harus diatur agar
**semua path mengembalikan `index.html`**, lalu React Router yang menentukan halamannya. Contoh:

* **Netlify**: buat `public/_redirects` berisi `/*  /index.html  200`
* **Vercel**: buat `vercel.json` berisi `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`
* **Nginx**: `try_files $uri /index.html;`

## Tugas akhir

Kerjakan secara berkelompok, kumpulkan tautan repositori dan video demo maksimal 5 menit.

1. **Modul Mata Kuliah** (wajib)
   * Backend: model `MataKuliah` (`kode`, `nama`, `sks` 1–6, `prodiId`), controller, dan rute CRUD
     dengan aturan akses seperti prodi.
   * Frontend: cukup tambahkan satu konfigurasi di `resources.jsx`. Tambahkan dukungan `type: 'number'`
     bila diperlukan, dan kirim `sks` sebagai angka, bukan string.
2. **Filter dosen per prodi** (wajib). Backend sudah mendukung `GET /dosen?prodi=SI`.
   Tambahkan pilihan prodi di atas tabel dosen, dengan nilai tersimpan di URL seperti pertemuan 3.
3. **Pencarian nama mahasiswa** (pilihan). Tambahkan parameter `q` di backend
   (petunjuk: `$regex` dengan escape karakter khusus) dan input pencarian di frontend.
4. **Detail prodi** (pilihan). Halaman `/prodi/:id` yang menampilkan data prodi, fakultasnya,
   daftar dosen, dan jumlah mahasiswa (petunjuk: `useParams`).

## Ringkasan

* Komponen berbasis konfigurasi mengurangi duplikasi; menambah modul cukup menambah data, bukan kode.
* Data relasi ditampilkan dari hasil `populate` dan diisi lewat `<select>` yang opsinya dari backend.
* Aturan integritas data (409 saat masih dipakai) dijaga backend; frontend cukup menampilkan pesannya.
* Build produksi menghasilkan berkas statis. Atur `VITE_API_URL`, `CORS_ORIGIN`, dan fallback SPA saat deploy.

---

Selamat! Aplikasi Anda kini sama dengan isi folder `frontend/` di repositori ini.
