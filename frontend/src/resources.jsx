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
