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
