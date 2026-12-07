const mongoose = require('mongoose');

const dosenSchema = new mongoose.Schema({
  nama: { type: String, required: [true, 'nama wajib diisi'], trim: true },
  nip: { type: String, required: [true, 'nip wajib diisi'], unique: true, trim: true },
  prodiId: { type: mongoose.Schema.Types.ObjectId, ref: 'Prodi', required: [true, 'prodiId wajib diisi'] },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Dosen', dosenSchema);
