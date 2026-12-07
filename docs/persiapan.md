# Persiapan

Sebelum pertemuan pertama, pastikan backend berjalan dan berisi data contoh.

## 1. Periksa perangkat

```bash
node -v    # minimal v20
npm -v
```

Pasang ekstensi VS Code berikut agar lebih nyaman:

* **ES7+ React/Redux/React-Native snippets**, untuk potongan kode cepat
* **Prettier**, untuk merapikan kode

Pasang juga **React Developer Tools** di browser (Chrome atau Firefox) untuk melihat komponen dan state.

## 2. Jalankan backend

Dari folder utama repositori:

```bash
npm install
cp .env.example .env      # lalu isi DB_URI, JWT_SECRET, dan lainnya
npm run seed              # mengisi 2 fakultas, 3 prodi, 3 dosen, 25 mahasiswa
npm run dev               # server berjalan di http://localhost:3000
```

Pastikan `.env` berisi minimal:

```ini
PORT=3000
DB_URI=mongodb://localhost:27017/paw2si5b
JWT_SECRET=isi-dengan-teks-acak-yang-panjang
JWT_EXPIRES_IN=1h
CORS_ORIGIN=http://localhost:5173
```

Uji di browser atau Postman: buka `http://localhost:3000/mahasiswa`. Bila muncul JSON berisi
`data`, `page`, dan `total`, backend siap.

## 3. Siapkan akun admin

Endpoint register selalu membuat akun berperan `user`. Untuk akun `admin`:

1. Daftarkan akun lewat Postman:

   ```http
   POST http://localhost:3000/auth/register
   Content-Type: application/json

   { "username": "admin", "password": "rahasia123" }
   ```

2. Ubah perannya langsung di MongoDB (lewat `mongosh` atau MongoDB Compass):

   ```js
   use paw2si5b
   db.users.updateOne({ username: "admin" }, { $set: { role: "admin" } })
   ```

Daftarkan juga satu akun biasa, misalnya `budi`, untuk menguji perbedaan hak akses.

## 4. Struktur akhir yang akan dibuat

```
restful-api-app-si5b/
├── app.js, controllers/, models/, routes/ ...   ← backend (sudah ada)
└── frontend/                                    ← dibuat mulai pertemuan 1
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx            titik masuk aplikasi
        ├── App.jsx             daftar rute
        ├── index.css           gaya tampilan
        ├── api.js              pembungkus fetch + token
        ├── auth.jsx            context login/logout
        ├── useApi.js           hook mengambil data
        ├── resources.jsx       konfigurasi halaman prodi/fakultas/dosen
        ├── components/
        │   ├── Layout.jsx
        │   ├── ErrorBox.jsx
        │   ├── Pagination.jsx
        │   ├── FormDialog.jsx
        │   └── SelectField.jsx
        └── pages/
            ├── Mahasiswa.jsx
            ├── ResourcePage.jsx
            ├── AuthForm.jsx
            ├── Login.jsx
            └── Register.jsx
```
