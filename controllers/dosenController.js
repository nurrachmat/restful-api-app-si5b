const Dosen = require('../models/dosenModel');
const Prodi = require('../models/prodiModel');
const { errorHttp } = require('../middlewares/errorHandler');

// Hanya field ini yang boleh diisi dari body
function ambilData(body) {
  const { nama, nip, prodiId } = body;
  return { nama, nip, prodiId };
}

// Controller mengoordinasikan dua Model: memvalidasi relasi ke Prodi
async function cekProdi(prodiId) {
  if (prodiId === undefined) return;
  if (!(await Prodi.exists({ _id: prodiId }))) {
    throw errorHttp(400, 'prodiId tidak ditemukan');
  }
}

exports.getAll = async (req, res) => {
  const filter = {};
  if (req.query.prodi) {
    const prodi = await Prodi.findOne({ kode: String(req.query.prodi).toUpperCase() });
    filter.prodiId = prodi ? prodi._id : { $in: [] };
  }
  res.json(await Dosen.find(filter).sort({ nama: 1 }).populate('prodiId', 'kode nama'));
};

exports.getById = async (req, res) => {
  const data = await Dosen.findById(req.params.id).populate('prodiId', 'kode nama');
  if (!data) throw errorHttp(404, 'Dosen tidak ditemukan');
  res.json(data);
};

exports.create = async (req, res) => {
  const body = ambilData(req.body);
  await cekProdi(body.prodiId);
  const data = await Dosen.create(body);
  res.status(201).json(data);
};

exports.update = async (req, res) => {
  const body = ambilData(req.body);
  await cekProdi(body.prodiId);
  const data = await Dosen.findByIdAndUpdate(
    req.params.id,
    body,
    { returnDocument: 'after', runValidators: true }
  );
  if (!data) throw errorHttp(404, 'Dosen tidak ditemukan');
  res.json(data);
};

exports.remove = async (req, res) => {
  const data = await Dosen.findByIdAndDelete(req.params.id);
  if (!data) throw errorHttp(404, 'Dosen tidak ditemukan');
  res.status(204).send();
};
