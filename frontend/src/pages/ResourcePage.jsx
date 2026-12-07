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
