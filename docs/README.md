# Membangun Frontend React untuk RESTful API Akademik

Panduan ini membimbing Anda membangun antarmuka web dengan **React** untuk backend
Express + MongoDB yang sudah kita buat sebelumnya. Materi dibagi menjadi **6 pertemuan**.
Setiap pertemuan menambah satu kemampuan baru pada aplikasi yang sama, sehingga di akhir
pertemuan ke-6 Anda memiliki aplikasi lengkap.

## Apa yang akan dibangun

Aplikasi **Sistem Akademik** dengan fitur:

* Daftar mahasiswa dengan filter prodi dan kota, pengurutan, serta pagination
* Masuk dan daftar akun memakai token JWT
* Tambah, ubah, dan hapus data mahasiswa, prodi, fakultas, dan dosen
* Tombol dan menu yang menyesuaikan peran pengguna (`user` atau `admin`)
* Relasi data: mahasiswa → prodi → fakultas, dosen → prodi

| Halaman | Semua orang | `user` | `admin` |
|---|---|---|---|
| Mahasiswa | lihat, filter, urutkan | tambah, ubah | + hapus |
| Prodi, Fakultas, Dosen | lihat | — | tambah, ubah, hapus |

## Peta pertemuan

| Pertemuan | Topik | Konsep React yang dipelajari |
|---|---|---|
| 1 | Mengenal React dan Vite | komponen, JSX, props, `useState`, `useEffect` |
| 2 | Routing, layout, dan mengambil data | React Router, `Outlet`, custom hook |
| 3 | Filter, sorting, dan pagination | `useSearchParams`, state di URL |
| 4 | Autentikasi dengan JWT | Context API, `localStorage`, rute terlindungi |
| 5 | Formulir dan CRUD mahasiswa | controlled input, `<dialog>`, POST/PUT/DELETE |
| 6 | Halaman generik, relasi, dan deploy | komponen berbasis konfigurasi, build produksi |

## Prasyarat

* Sudah mengikuti pembuatan backend (Express, Mongoose, JWT) di repositori ini
* Memahami dasar JavaScript modern: `const`/`let`, arrow function, destructuring,
  spread (`...`), `async`/`await`, dan `fetch`
* Node.js versi 20 atau lebih baru, MongoDB, VS Code, dan browser modern

## Cara memakai panduan ini

1. Kerjakan pertemuan secara berurutan. Kode di setiap pertemuan melanjutkan pertemuan sebelumnya.
2. Ketik kodenya sendiri, jangan hanya menyalin. Komentar di dalam kode menjelaskan alasan setiap bagian.
3. Di akhir setiap pertemuan ada bagian **Uji coba** dan **Latihan**. Pastikan uji coba berhasil sebelum lanjut.
4. Kode akhir lengkap tersedia di folder `frontend/` repositori ini. Gunakan untuk membandingkan bila ada yang tidak berjalan.

{% hint style="info" %}
Istilah dan nama variabel dalam kode memakai bahasa Indonesia agar konsisten dengan backend
(`ambilData`, `punyaRole`, `bolehTulis`). Nama bawaan React dan JavaScript tetap dalam bahasa Inggris.
{% endhint %}
