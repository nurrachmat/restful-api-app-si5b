# Pertemuan 3 — Filter, Sorting, dan Pagination

## Tujuan

Setelah pertemuan ini Anda mampu:

* Memanfaatkan query string backend (`page`, `limit`, `sort`, `prodi`, `kota`) dari frontend
* Menyimpan status filter di URL dengan `useSearchParams`
* Membuat komponen `Pagination` yang dapat dipakai ulang
* Membedakan input yang langsung menerapkan filter dan input yang menunggu selesai diketik

## 1. Query string yang didukung backend

Lihat kembali `controllers/mahasiswaController.js`. Endpoint `GET /mahasiswa` menerima:

| Parameter | Contoh | Arti |
|---|---|---|
| `page` | `2` | halaman ke-2 (mulai dari 1) |
| `limit` | `25` | jumlah data per halaman (maks. 50) |
| `sort` | `nama`, `-nama` | urut naik; awalan `-` berarti turun. Bawaan `-createdAt` |
| `prodi` | `SI` | hanya mahasiswa prodi dengan kode tersebut |
| `kota` | `Palembang` | hanya mahasiswa dengan `alamat.kota` tersebut |

Contoh: `/mahasiswa?prodi=SI&sort=nama&page=2`. Coba dulu di browser lewat `http://localhost:3000`.

## 2. Mengapa filter disimpan di URL?

Kita bisa menyimpan filter di `useState`, tetapi filter akan hilang saat halaman di-*refresh*
dan tidak bisa dibagikan. Bila disimpan di URL:

* Refresh tetap menampilkan halaman dan filter yang sama
* Tautan bisa dikirim ke teman: `/mahasiswa?prodi=TI&page=2`
* Tombol **Back** browser kembali ke filter sebelumnya

React Router menyediakan `useSearchParams()`, mirip `useState` tetapi untuk query string:

```js
const [params, setParams] = useSearchParams();
params.get('page');            // baca → '2' (selalu string) atau null
setParams({ page: '3' });      // tulis → URL menjadi ?page=3
```

## 3. Fungsi bantu `qs()`

Tambahkan di bagian bawah `src/api.js`. Fungsi ini menyusun query string dan membuang nilai kosong,
sehingga tidak ada `?kota=&prodi=` yang mengotori URL.

**`src/api.js`** (tambahkan)

```js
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

```js
qs({ page: '1', kota: '', prodi: 'SI' })   // → '?page=1&prodi=SI'
```

## 4. Komponen `Pagination`

Komponen ini tidak tahu apa pun tentang mahasiswa. Ia hanya menerima angka dan memanggil
`onChange(halamanBaru)`. Komponen yang memakainya yang memutuskan apa yang terjadi.
Inilah pola **"data turun lewat props, peristiwa naik lewat callback"**.

**`src/components/Pagination.jsx`**

```jsx
export default function Pagination({ page, totalPages, total, onChange }) {
  if (!total) return null;
  return (
    <div className="pagination">
      <span className="redup">{total} data</span>
      <div className="pagination-tombol">
        <button className="btn tipis" disabled={page <= 1} onClick={() => onChange(page - 1)}>‹ Sebelumnya</button>
        <span>Halaman {page} dari {totalPages}</span>
        <button className="btn tipis" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Berikutnya ›</button>
      </div>
    </div>
  );
}
```

## 5. Halaman Mahasiswa dengan filter

**`src/pages/Mahasiswa.jsx`**

```jsx
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { qs } from '../api.js';
import { useApi } from '../useApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import Pagination from '../components/Pagination.jsx';

const SORT = [
  { value: '-createdAt', label: 'Terbaru' },
  { value: 'createdAt', label: 'Terlama' },
  { value: 'nama', label: 'Nama A–Z' },
  { value: '-nama', label: 'Nama Z–A' },
  { value: 'nim', label: 'NIM naik' },
  { value: '-nim', label: 'NIM turun' },
];

export default function Mahasiswa() {
  const [params, setParams] = useSearchParams();

  // Status filter disimpan di URL agar bisa dibagikan / di-refresh
  const q = {
    page: params.get('page') || '1',
    limit: params.get('limit') || '10',
    sort: params.get('sort') || '-createdAt',
    prodi: params.get('prodi') || '',
    kota: params.get('kota') || '',
  };
  const [kotaInput, setKotaInput] = useState(q.kota);
  // Sinkronkan input bila URL berubah (tombol back/forward)
  useEffect(() => setKotaInput(q.kota), [q.kota]);

  const { data, error, loading } = useApi(`/mahasiswa${qs(q)}`);
  const { data: daftarProdi } = useApi('/prodi');

  const setQ = (perubahan) => {
    const baru = { ...q, ...perubahan };
    // Filter berubah -> kembali ke halaman 1
    if (!('page' in perubahan)) baru.page = '1';
    setParams(Object.fromEntries(Object.entries(baru).filter(([, v]) => v !== '')));
  };

  const baris = data?.data ?? [];

  return (
    <section>
      <div className="judul-halaman">
        <h1>Mahasiswa</h1>
      </div>

      <form
        className="filter"
        onSubmit={(e) => { e.preventDefault(); setQ({ kota: kotaInput.trim() }); }}
      >
        <label className="field">
          <span>Prodi</span>
          <select value={q.prodi} onChange={(e) => setQ({ prodi: e.target.value })}>
            <option value="">Semua prodi</option>
            {(daftarProdi ?? []).map((p) => <option key={p._id} value={p.kode}>{p.kode} — {p.nama}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Kota</span>
          <input
            value={kotaInput}
            placeholder="mis. Palembang"
            onChange={(e) => setKotaInput(e.target.value)}
            onBlur={() => kotaInput.trim() !== q.kota && setQ({ kota: kotaInput.trim() })}
          />
        </label>
        <label className="field">
          <span>Urutkan</span>
          <select value={q.sort} onChange={(e) => setQ({ sort: e.target.value })}>
            {SORT.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Per halaman</span>
          <select value={q.limit} onChange={(e) => setQ({ limit: e.target.value })}>
            {['10', '25', '50'].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
      </form>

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

      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          onChange={(p) => setQ({ page: String(p) })}
        />
      )}
    </section>
  );
}
```

### Membaca kode di atas

**Alur data.** Tidak ada state untuk "halaman saat ini" atau "prodi terpilih". Semuanya dibaca dari URL:

```
pengguna memilih prodi TI
  → setQ({ prodi: 'TI' })
  → URL berubah menjadi ?prodi=TI&page=1&...
  → komponen dirender ulang, q.prodi = 'TI'
  → path useApi berubah → data diambil ulang
```

**Kembali ke halaman 1.** Bila pengguna di halaman 3 lalu memilih prodi lain, hasilnya bisa saja
hanya 1 halaman. Karena itu `setQ` mengatur `page` ke `'1'` setiap kali yang diubah bukan `page`.

**Controlled input.** Atribut `value={q.prodi}` dan `onChange` membuat `<select>` dikendalikan React:
yang tampil selalu sama dengan state. Input jenis ini disebut *controlled input*.

**Dua cara menerapkan filter.**

* `<select>` langsung menerapkan filter saat berubah, karena pilihannya sedikit dan pasti.
* Input kota memakai state sementara `kotaInput`. Filter baru diterapkan saat **Enter**
  (`onSubmit`) atau saat input kehilangan fokus (`onBlur`). Bila setiap ketikan langsung
  mengubah URL, aplikasi mengirim permintaan untuk "P", "Pa", "Pal", dan seterusnya.

**`e.preventDefault()`** mencegah browser mengirim formulir dengan cara lama (memuat ulang halaman).

## Uji coba

1. Pilih prodi **TI**. URL menjadi `?prodi=TI&...` dan tabel hanya berisi mahasiswa TI.
2. Ketik `Palembang` di Kota lalu tekan Enter. Filter bertambah.
3. Tekan **F5**. Filter dan halaman tetap sama.
4. Ubah urutan menjadi **Nama A–Z**, lalu klik **Berikutnya ›**. Tekan tombol **Back** browser dua kali dan perhatikan tabel mengikuti.
5. Ketik kota yang tidak ada, misalnya `Jakarta`. Muncul "Tidak ada mahasiswa yang cocok" dan pagination hilang.
6. Buka tab Network dan perhatikan permintaan `/api/mahasiswa?...` berubah sesuai filter.

## Latihan

1. Tambahkan tombol **Reset filter** yang mengembalikan semua filter ke bawaan (petunjuk: `setParams({})`).
2. Tambahkan pilihan urutan **Terbaru** dan **Terlama** ke halaman lain yang Anda buat di latihan pertemuan 2.
3. Ubah `Pagination` agar menampilkan tombol nomor halaman (1, 2, 3, …) bila `totalPages` ≤ 7.
4. Backend mendukung `?fields=nama,nim`. Apa yang terjadi pada kolom Prodi bila parameter ini dipakai? Jelaskan alasannya dari kode controller.

## Ringkasan

* State yang perlu dibagikan atau bertahan saat refresh sebaiknya disimpan di URL (`useSearchParams`).
* Mengubah filter harus mengembalikan pagination ke halaman 1.
* Komponen seperti `Pagination` dibuat "bodoh": menerima props dan memanggil callback, sehingga mudah dipakai ulang.
