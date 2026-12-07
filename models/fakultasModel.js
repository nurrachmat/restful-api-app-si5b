const mongoose = require('mongoose');

const fakultasSchema = new mongoose.Schema({
  nama: { type: String, required: [true, 'nama wajib diisi'], unique: true, trim: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Fakultas', fakultasSchema, 'fakultas');
