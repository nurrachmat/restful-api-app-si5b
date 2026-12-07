# Pertemuan 5 — Formulir dan CRUD Mahasiswa

## Tujuan

Setelah pertemuan ini Anda mampu:

* Membuat formulir dengan *controlled input* dan menampilkannya dalam dialog modal
* Mengirim data dengan `POST`, `PUT`, dan `DELETE` lalu memuat ulang tabel
* Mengubah bentuk data antara respons backend dan nilai formulir
* Menampilkan error validasi dari backend
* Menyesuaikan tombol dengan peran pengguna

## 1. Rencana

| Aksi | Endpoint | Peran yang diizinkan backend |
|---|---|---|
| Tambah | `POST /mahasiswa` | `user`, `admin` |
| Ubah | `PUT /mahasiswa/:id` | `user`, `admin` |
| Hapus | `DELETE /mahasiswa/:id` | `admin` |

Formulir tambah dan ubah memakai **satu** komponen dialog yang sama. Bedanya hanya judul,
nilai awal, dan endpoint yang dipanggil.

## 2. Dialog formulir generik

Elemen HTML `<dialog>` dengan `showModal()` sudah menyediakan latar gelap, fokus otomatis,
dan tombol **Esc** untuk menutup, tanpa pustaka tambahan.

Komponen ini menerima **daftar field** sebagai props, sehingga bisa dipakai untuk mahasiswa,
prodi, dosen, dan fakultas.

**`src/components/FormDialog.jsx`**

```jsx
import { useEffect, useRef, useState } from 'react';
import ErrorBox from './ErrorBox.jsx';
import SelectField from './SelectField.jsx';

// Dialog formulir generik. `initial` berisi nilai awal per field (string),
// `onSubmit(values)` dipanggil dengan nilai akhir dan boleh melempar ApiError.
export default function FormDialog({ title, fields, initial, onSubmit, onClose }) {
  const ref = useRef(null);
  const [values, setValues] = useState(initial);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dlg = ref.current;
    dlg.showModal();
    return () => dlg.close();
  }, []);

  const ubah = (name, v) => setValues((s) => ({ ...s, [name]: v }));

  const kirim = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <dialog ref={ref} className="dialog" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <form onSubmit={kirim}>
        <h2>{title}</h2>
        <ErrorBox error={error} />
        {fields.map((f) => (
          <label key={f.name} htmlFor={f.name} className="field">
            <span>{f.label}{f.required && <i className="wajib"> *</i>}</span>
            {f.type === 'select' ? (
              <SelectField field={f} value={values[f.name] ?? ''} onChange={(v) => ubah(f.name, v)} />
            ) : (
              <input
                id={f.name}
                type={f.type || 'text'}
                value={values[f.name] ?? ''}
                placeholder={f.placeholder}
                required={f.required}
                onChange={(e) => ubah(f.name, e.target.value)}
              />
            )}
          </label>
        ))}
        <div className="aksi-dialog">
          <button type="button" className="btn tipis" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="btn utama" disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
```

Konsep baru:

* **`useRef`** memberi akses langsung ke elemen DOM. Kita butuh ini karena `showModal()` adalah
  method milik elemen `<dialog>`, bukan sesuatu yang bisa diatur lewat JSX.
* **Satu state untuk semua field.** `values` berbentuk `{ nim: '…', nama: '…' }`.
  `ubah(name, v)` menyalin objek lama (`...s`) lalu mengganti satu kunci.
  Jangan mengubah objek state secara langsung (`values.nama = 'x'`), karena React tidak akan tahu ada perubahan.
* **`onSubmit` melempar error bila gagal.** Dialog menangkapnya dan menampilkan pesan, dan dialog tetap terbuka
  agar pengguna bisa memperbaiki isian.
* **`onCancel`** menangkap tombol Esc agar state induk ikut diperbarui lewat `onClose`.

## 3. Select yang opsinya dari backend

Field prodi harus berupa pilihan dari data prodi di database.

**`src/components/SelectField.jsx`**

```jsx
import { useApi } from '../useApi.js';

// <select> yang opsinya diambil dari endpoint backend (mis. /prodi)
export default function SelectField({ field, value, onChange }) {
  const { data, loading } = useApi(field.optionsFrom);
  const opsi = Array.isArray(data) ? data : [];
  return (
    <select
      id={field.name}
      value={value}
      required={field.required}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{loading ? 'Memuat…' : field.required ? '— pilih —' : '— tidak ada —'}</option>
      {opsi.map((o) => (
        <option key={o._id} value={o._id}>{field.optionLabel(o)}</option>
      ))}
    </select>
  );
}
```

Field yang dikirim ke `FormDialog` misalnya:

```js
{
  name: 'prodiId',
  label: 'Prodi',
  type: 'select',
  optionsFrom: '/prodi',                          // endpoint sumber opsi
  optionLabel: (p) => `${p.kode} — ${p.nama}`,    // teks setiap opsi
}
```

## 4. Bentuk data: backend ≠ formulir

Data dari backend dan nilai formulir punya bentuk berbeda:

| | Respons `GET /mahasiswa` | Nilai formulir | Body `POST`/`PUT` |
|---|---|---|---|
| prodi | `prodiId: { _id, kode, nama }` (hasil `populate`) | `prodiId: '665f…'` | `prodiId: '665f…'` atau `null` |
| alamat | `alamat: { jalan, kota }` | `jalan: '…'`, `kota: '…'` | `alamat: { jalan, kota }` |

Karena itu kita buat dua fungsi pengubah: **`keForm`** (backend → formulir) dan **`keBody`** (formulir → backend).
Prodi kosong dikirim sebagai `null`, karena string kosong `''` bukan ObjectId yang valid dan akan ditolak backend.

## 5. Halaman Mahasiswa lengkap

Perbarui `src/pages/Mahasiswa.jsx` menjadi versi akhir berikut. Dibandingkan pertemuan 3, yang baru:

* Konstanta `FIELDS`, fungsi `keForm` dan `keBody`
* State `form` (dialog terbuka atau tidak) dan `aksiError` (error saat menghapus)
* Fungsi `simpan` dan `hapus`, lalu `reload()` dari `useApi`
* Kolom **Aksi** dan tombol yang menyesuaikan peran
* Efek yang mundur satu halaman bila halaman terakhir menjadi kosong setelah dihapus

**`src/pages/Mahasiswa.jsx`**

```jsx
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api, qs } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useApi } from '../useApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import FormDialog from '../components/FormDialog.jsx';
import Pagination from '../components/Pagination.jsx';

const SORT = [
  { value: '-createdAt', label: 'Terbaru' },
  { value: 'createdAt', label: 'Terlama' },
  { value: 'nama', label: 'Nama A–Z' },
  { value: '-nama', label: 'Nama Z–A' },
  { value: 'nim', label: 'NIM naik' },
  { value: '-nim', label: 'NIM turun' },
];

const FIELDS = [
  { name: 'nim', label: 'NIM', required: true },
  { name: 'nama', label: 'Nama', required: true },
  {
    name: 'prodiId',
    label: 'Prodi',
    type: 'select',
    optionsFrom: '/prodi',
    optionLabel: (p) => `${p.kode} — ${p.nama}`,
  },
  { name: 'jalan', label: 'Jalan' },
  { name: 'kota', label: 'Kota' },
];

// Data dari backend -> nilai formulir (semua string)
function keForm(m) {
  return {
    nim: m?.nim ?? '',
    nama: m?.nama ?? '',
    prodiId: (m?.prodiId && typeof m.prodiId === 'object' ? m.prodiId._id : m?.prodiId) ?? '',
    jalan: m?.alamat?.jalan ?? '',
    kota: m?.alamat?.kota ?? '',
  };
}

// Nilai formulir -> body request
function keBody(v) {
  return {
    nim: v.nim,
    nama: v.nama,
    prodiId: v.prodiId || null,
    alamat: { jalan: v.jalan, kota: v.kota },
  };
}

export default function Mahasiswa() {
  const { punyaRole } = useAuth();
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState(null);
  const [aksiError, setAksiError] = useState(null);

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

  const { data, error, loading, reload } = useApi(`/mahasiswa${qs(q)}`);
  const { data: daftarProdi } = useApi('/prodi');

  const setQ = (perubahan) => {
    const baru = { ...q, ...perubahan };
    // Filter berubah -> kembali ke halaman 1
    if (!('page' in perubahan)) baru.page = '1';
    setParams(Object.fromEntries(Object.entries(baru).filter(([, v]) => v !== '')));
  };

  // Halaman terakhir menjadi kosong (mis. setelah menghapus) -> mundur satu halaman
  useEffect(() => {
    if (data && data.data.length === 0 && data.page > 1 && data.totalPages > 0) {
      setQ({ page: String(data.totalPages) });
    }
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const bolehTulis = punyaRole('user', 'admin');
  const bolehHapus = punyaRole('admin');
  const baris = data?.data ?? [];

  const simpan = async (values) => {
    const item = form.item;
    await api(item ? `/mahasiswa/${item._id}` : '/mahasiswa', {
      method: item ? 'PUT' : 'POST',
      body: keBody(values),
    });
    setForm(null);
    reload();
  };

  const hapus = async (m) => {
    if (!window.confirm(`Hapus mahasiswa ${m.nama} (${m.nim})?`)) return;
    setAksiError(null);
    try {
      await api(`/mahasiswa/${m._id}`, { method: 'DELETE' });
      reload();
    } catch (err) {
      setAksiError(err);
    }
  };

  return (
    <section>
      <div className="judul-halaman">
        <h1>Mahasiswa</h1>
        {bolehTulis && <button className="btn utama" onClick={() => setForm({})}>+ Tambah Mahasiswa</button>}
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

      <ErrorBox error={error || aksiError} />

      <div className="kartu tabel-wrap">
        <table>
          <thead>
            <tr>
              <th>NIM</th>
              <th>Nama</th>
              <th>Prodi</th>
              <th>Alamat</th>
              {bolehTulis && <th className="kanan">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {baris.map((m) => (
              <tr key={m._id}>
                <td className="mono">{m.nim}</td>
                <td>{m.nama}</td>
                <td>{m.prodiId ? <span className="badge" title={m.prodiId.nama}>{m.prodiId.kode}</span> : '—'}</td>
                <td>{[m.alamat?.jalan, m.alamat?.kota].filter(Boolean).join(', ') || '—'}</td>
                {bolehTulis && (
                  <td className="kanan nowrap">
                    <button className="btn tipis kecil" onClick={() => setForm({ item: m })}>Ubah</button>
                    {bolehHapus && <> <button className="btn bahaya kecil" onClick={() => hapus(m)}>Hapus</button></>}
                  </td>
                )}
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

      {form && (
        <FormDialog
          title={form.item ? 'Ubah Mahasiswa' : 'Tambah Mahasiswa'}
          fields={FIELDS}
          initial={keForm(form.item)}
          onSubmit={simpan}
          onClose={() => setForm(null)}
        />
      )}
    </section>
  );
}
```

### Membaca kode di atas

**State `form`.** Nilainya `null` (dialog tertutup), `{}` (tambah), atau `{ item: m }` (ubah).
Satu state menjelaskan dua hal sekaligus: apakah dialog terbuka dan apakah sedang mengubah data.
Dialog hanya dirender bila `form` tidak `null` (`{form && <FormDialog … />}`), sehingga setiap
kali dibuka, `FormDialog` dibuat baru dengan nilai awal yang segar.

**`simpan`.** Endpoint dan method dipilih berdasarkan ada tidaknya `form.item`.
Bila `api()` gagal, error **tidak ditangkap di sini** dan dibiarkan naik ke `FormDialog`, yang menampilkannya.

**`hapus`.** `window.confirm` adalah cara paling sederhana untuk meminta konfirmasi.
Error (misalnya 403 karena bukan admin) ditampilkan lewat `aksiError` di atas tabel.

**Hak akses di tampilan.**

```js
const bolehTulis = punyaRole('user', 'admin');   // tombol Tambah dan Ubah
const bolehHapus = punyaRole('admin');            // tombol Hapus
```

Nilai ini disamakan dengan aturan `hanyaRole` di `routes/mahasiswaRoutes.js`. Bila aturan backend berubah,
tampilan juga perlu disesuaikan.

**Mundur halaman otomatis.** Bila Anda menghapus satu-satunya data di halaman 3, respons halaman 3 menjadi kosong.
Efek di komponen mendeteksi kondisi ini dan pindah ke halaman terakhir yang masih berisi data.

## Uji coba

Lakukan sebagai tiga jenis pengguna:

| Langkah | Tamu | `user` | `admin` |
|---|---|---|---|
| Tombol **+ Tambah Mahasiswa** | tidak ada | ada | ada |
| Tombol **Ubah** | tidak ada | ada | ada |
| Tombol **Hapus** | tidak ada | tidak ada | ada |

Lalu, sebagai `admin`:

1. Tambah mahasiswa dengan NIM yang sudah ada (mis. `2301001`). Muncul "Nilai nim sudah dipakai" (409).
2. Kosongkan nama, lalu hapus atribut `required` lewat DevTools → Elements dan kirim.
   Backend tetap menolak dengan "nama wajib diisi". Inilah alasan validasi backend wajib ada.
3. Ubah prodi seorang mahasiswa dan simpan. Lencana prodi di tabel ikut berubah.
4. Pindah ke halaman terakhir, hapus semua datanya satu per satu. Tabel otomatis mundur satu halaman.
5. Tekan **Esc** saat dialog terbuka. Dialog tertutup tanpa menyimpan.

## Latihan

1. Tampilkan pesan singkat "Data berhasil disimpan" selama 3 detik setelah menyimpan (petunjuk: `setTimeout`).
2. Ganti `window.confirm` dengan dialog konfirmasi buatan sendiri memakai `<dialog>`.
3. Tambahkan validasi di frontend: NIM hanya boleh angka (petunjuk: atribut `pattern="\d+"` dan `inputMode="numeric"`).
4. Saat ini tombol Ubah juga tampil untuk `user` pada semua mahasiswa. Diskusikan: bagaimana bila
   aturan bisnis menyatakan `user` hanya boleh mengubah data yang ia buat sendiri? Bagian mana saja yang harus diubah?

## Ringkasan

* Controlled input + satu objek state membuat formulir mudah dikelola.
* `<dialog>` + `useRef` memberi modal yang aksesibel tanpa pustaka tambahan.
* Pisahkan bentuk data backend dan bentuk data formulir dengan fungsi pengubah.
* Biarkan error dari `api()` naik ke komponen yang paling tepat untuk menampilkannya.
