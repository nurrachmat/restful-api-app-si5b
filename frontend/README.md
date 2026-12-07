# Frontend Sistem Akademik (React + Vite)

Antarmuka untuk backend Express di folder induk.

## Menjalankan

```bash
# 1. Jalankan backend (dari folder induk), pastikan MongoDB aktif
npm run seed   # opsional: data contoh
npm run dev    # http://localhost:3000

# 2. Jalankan frontend (dari folder ini)
npm install
npm run dev    # http://localhost:5173
```

Selama pengembangan, permintaan ke `/api/*` diteruskan oleh Vite ke `http://localhost:3000`
(ubah dengan variabel lingkungan `BACKEND_URL`). Untuk produksi, isi `VITE_API_URL`
dengan alamat backend lalu `npm run build`; pastikan `CORS_ORIGIN` di backend berisi alamat frontend.

## Fitur

| Halaman | Semua orang | user | admin |
|---|---|---|---|
| Mahasiswa | lihat, filter prodi/kota, urutkan, pagination | tambah, ubah | + hapus |
| Prodi, Fakultas, Dosen | lihat | — | tambah, ubah, hapus |

Register selalu membuat akun `user`. Untuk akun `admin`, ubah field `role` langsung di MongoDB.

## Struktur

```
src/
  api.js              pembungkus fetch + token JWT
  auth.jsx            context login/register/logout, cek peran
  useApi.js           hook GET data
  resources.jsx       konfigurasi halaman CRUD prodi/fakultas/dosen
  components/         Layout, FormDialog, SelectField, Pagination, ErrorBox
  pages/              Mahasiswa, ResourcePage, Login, Register
```
