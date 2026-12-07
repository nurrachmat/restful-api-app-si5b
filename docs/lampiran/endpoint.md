# Referensi Endpoint Backend

Semua endpoint diakses dari frontend dengan awalan `/api` (lewat proxy Vite).
Kolom **Akses** menunjukkan siapa yang boleh memanggil; "publik" berarti tanpa token.

## Autentikasi

| Method | Path | Body | Akses | Respons sukses |
|---|---|---|---|---|
| POST | `/auth/register` | `{ username, password }` | publik | `201 { id, username, role }` |
| POST | `/auth/login` | `{ username, password }` | publik | `200 { token }` |
| GET | `/auth/me` | — | login | `200 { id, username, role, berlakuSampai }` |

## Mahasiswa

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/mahasiswa` | publik | query: `page`, `limit` (≤ 50), `sort`, `prodi` (kode), `kota`, `fields` |
| GET | `/mahasiswa/:id` | publik | `prodiId` di-populate |
| POST | `/mahasiswa` | user, admin | `{ nim, nama, prodiId?, alamat?: { jalan, kota } }` |
| PUT | `/mahasiswa/:id` | user, admin | field sama dengan POST |
| DELETE | `/mahasiswa/:id` | admin | `204` |

Respons `GET /mahasiswa`: `{ data, page, limit, total, totalPages }`.

## Prodi

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/prodi` | publik | query `fakultasId`; `fakultasId` di-populate |
| GET | `/prodi/:id` | publik | |
| POST | `/prodi` | admin | `{ kode, nama, fakultasId }` |
| PUT | `/prodi/:id` | admin | |
| DELETE | `/prodi/:id` | admin | 409 bila masih dipakai mahasiswa/dosen |

## Fakultas

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/fakultas` | publik | |
| GET | `/fakultas/:id` | publik | |
| POST | `/fakultas` | admin | `{ nama }` |
| PUT | `/fakultas/:id` | admin | |
| DELETE | `/fakultas/:id` | admin | 409 bila masih punya prodi |

## Dosen

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/dosen` | publik | query `prodi` (kode); `prodiId` di-populate |
| GET | `/dosen/:id` | publik | |
| POST | `/dosen` | admin | `{ nama, nip, prodiId }` |
| PUT | `/dosen/:id` | admin | |
| DELETE | `/dosen/:id` | admin | |

## Kode status yang perlu ditangani frontend

| Status | Arti | Contoh pesan |
|---|---|---|
| 400 | Data tidak valid | `Data tidak valid` + `detail: ["nama wajib diisi"]` |
| 401 | Belum login / token tidak berlaku | `Token tidak ditemukan`, `Token kedaluwarsa` |
| 403 | Peran tidak diizinkan | `Akses ditolak: peran Anda tidak diizinkan` |
| 404 | Data tidak ditemukan | `Data tidak ditemukan` |
| 409 | Duplikat atau masih dipakai | `Nilai nim sudah dipakai` |
| 500 | Kesalahan server | `Terjadi kesalahan pada server` |
