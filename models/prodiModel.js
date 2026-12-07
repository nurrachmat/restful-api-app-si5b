const mongoose = require('mongoose');

const prodiSchema = new mongoose.Schema({
  kode: { type: String, required: [true, 'kode wajib diisi'], unique: true, trim: true, uppercase: true },
  nama: { type: String, required: [true, 'nama wajib diisi'], trim: true },
  // Setiap prodi berada di bawah satu fakultas
  fakultasId: { type: mongoose.Schema.Types.ObjectId, ref: 'Fakultas', required: [true, 'fakultasId wajib diisi'] },
});

module.exports = mongoose.model('Prodi', prodiSchema);
