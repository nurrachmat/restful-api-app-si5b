// seed.js
// Mengisi basis data dengan 2 fakultas, 3 prodi, 3 dosen, dan 25 mahasiswa. Aman dijalankan berulang:
// data lama dihapus dulu.
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Fakultas = require('./models/fakultasModel');
const Prodi = require('./models/prodiModel');
const Dosen = require('./models/dosenModel');
const Mahasiswa = require('./models/mahasiswaModel');

const NAMA = ['Andi', 'Budi', 'Citra', 'Dewi', 'Eko', 'Fitri', 'Gita', 'Hadi', 'Indra', 'Joko',
  'Kiki', 'Lina', 'Maya', 'Nanda', 'Oka', 'Putri', 'Qori', 'Rina', 'Sari', 'Tono',
  'Umar', 'Vina', 'Wawan', 'Yuni', 'Zaki'];
const KOTA = ['Palembang', 'Indralaya', 'Prabumulih', 'Lubuklinggau'];

async function main() {
  await mongoose.connect(process.env.DB_URI);
  await Mahasiswa.deleteMany({});
  await Dosen.deleteMany({});
  await Prodi.deleteMany({});
  await Fakultas.deleteMany({});

  const [fikr, feb] = await Fakultas.insertMany([
    { nama: 'Fakultas Ilmu Komputer dan Rekayasa' },
    { nama: 'Fakultas Ekonomi dan Bisnis' },
  ]);

  const prodi = await Prodi.insertMany([
    { kode: 'SI', nama: 'Sistem Informasi', fakultasId: fikr._id },
    { kode: 'TI', nama: 'Teknik Informatika', fakultasId: fikr._id },
    { kode: 'MI', nama: 'Manajemen Informatika', fakultasId: feb._id },
  ]);

  const dosen = await Dosen.insertMany([
    { nama: 'Ahmad, M.Kom.', nip: '111111', prodiId: prodi[0]._id },
    { nama: 'Budi, M.Kom.', nip: '222222', prodiId: prodi[1]._id },
    { nama: 'Citra, M.M.', nip: '333333', prodiId: prodi[2]._id },
  ]);

  const mahasiswa = NAMA.map((nama, i) => ({
    nama,
    nim: String(2301001 + i),
    alamat: { jalan: `Jl. Contoh No. ${i + 1}`, kota: KOTA[i % KOTA.length] },
    prodiId: prodi[i % 3]._id, // SI, TI, MI bergantian
  }));
  await Mahasiswa.insertMany(mahasiswa);

  console.log(`Seed selesai: 2 fakultas, ${prodi.length} prodi, ${dosen.length} dosen, ${mahasiswa.length} mahasiswa`);
  await mongoose.disconnect();
}

main().catch((err) => { console.error(err.message); process.exit(1); });