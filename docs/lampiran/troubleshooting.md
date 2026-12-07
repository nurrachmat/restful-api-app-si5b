# Mengatasi Masalah Umum

### Halaman menampilkan "Tidak dapat terhubung ke server"

Backend tidak berjalan atau tidak di port 3000. Jalankan `npm run dev` di folder utama.
Bila backend memakai port lain, jalankan frontend dengan `BACKEND_URL=http://localhost:4000 npm run dev`.

### Terminal Vite menampilkan `http proxy error ... ECONNREFUSED`

Sama dengan di atas: proxy Vite tidak bisa menghubungi backend.

### Backend gagal start: `Gagal terhubung: connect ECONNREFUSED 127.0.0.1:27017`

MongoDB belum berjalan. Nyalakan layanan MongoDB (Windows: **Services → MongoDB Server → Start**),
atau periksa `DB_URI` di `.env`.

### Semua permintaan `/api/...` mengembalikan 404 berisi HTML

Proxy belum aktif. Pastikan `vite.config.js` berisi bagian `server.proxy`, lalu hentikan dan jalankan ulang `npm run dev`.

### Error CORS di console browser

Anda memanggil `http://localhost:3000` secara langsung, bukan lewat `/api`. Periksa `BASE` di `api.js` dan
pastikan `VITE_API_URL` kosong saat pengembangan. Di produksi, pastikan `CORS_ORIGIN` di backend sama
persis dengan alamat frontend (termasuk `https://`, tanpa garis miring di akhir).

### Tombol Tambah/Hapus tidak muncul padahal sudah login

Periksa peran akun di lencana header. Akun hasil register selalu `user`; lihat bab Persiapan untuk membuat admin.
Setelah mengubah peran di database, keluar lalu masuk lagi agar token baru memuat peran yang baru.

### Selalu keluar sendiri setelah beberapa saat

Token kedaluwarsa sesuai `JWT_EXPIRES_IN`. Ini perilaku yang benar; masuk lagi.

### Prodi tampil tanpa fakultas ("—")

Data prodi dibuat sebelum relasi fakultas ada. Jalankan `npm run seed` di folder utama untuk mengisi ulang data contoh.

### Data dimuat dua kali (terlihat di tab Network)

Normal saat pengembangan karena `StrictMode` menjalankan efek dua kali untuk membantu menemukan bug. Tidak terjadi setelah `npm run build`.

### `Error: useAuth ... undefined` atau `Cannot destructure property 'user'`

Komponen dipakai di luar `AuthProvider`. Pastikan `main.jsx` membungkus `<App />` dengan `<AuthProvider>`.

### `useNavigate() may be used only in the context of a <Router>`

`AuthProvider` atau komponen lain berada di luar `BrowserRouter`. Urutannya harus `BrowserRouter` → `AuthProvider` → `App`.

### Halaman 404 saat refresh setelah deploy

Hosting belum diatur untuk SPA. Lihat bagian **Rute SPA di hosting** pada pertemuan 6.
