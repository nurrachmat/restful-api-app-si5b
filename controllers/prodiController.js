const Prodi = require('../models/prodiModel');
const Fakultas = require('../models/fakultasModel');
const Mahasiswa = require('../models/mahasiswaModel');
const Dosen = require('../models/dosenModel');
const { errorHttp } = require('../middlewares/errorHandler');

// Hanya field ini yang boleh diisi dari body
function ambilData(body) {
  const { kode, nama, fakultasId } = body;
  return { kode, nama, fakultasId };
}

// Memastikan fakultasId (bila dikirim) merujuk ke fakultas yang ada
async function cekFakultas(fakultasId) {
  if (fakultasId === undefined) return;
  if (!(await Fakultas.exists({ _id: fakultasId }))) {
    throw errorHttp(400, 'fakultasId tidak ditemukan');
  }
}

// GET /prodi            -> semua prodi
// GET /prodi?fakultasId= -> prodi milik satu fakultas
exports.getAll = async (req, res) => {
  const filter = {};
  if (req.query.fakultasId) filter.fakultasId = String(req.query.fakultasId);
  res.json(await Prodi.find(filter).sort({ kode: 1 }).populate('fakultasId', 'nama'));
};

exports.getById = async (req, res) => {
  const data = await Prodi.findById(req.params.id).populate('fakultasId', 'nama');
  if (!data) throw errorHttp(404, 'Prodi tidak ditemukan');
  res.json(data);
};

exports.create = async (req, res) => {
  const body = ambilData(req.body);
  await cekFakultas(body.fakultasId);
  const data = await Prodi.create(body);
  res.status(201).json(data);
};

exports.update = async (req, res) => {
  const body = ambilData(req.body);
  await cekFakultas(body.fakultasId);
  const data = await Prodi.findByIdAndUpdate(
    req.params.id,
    body,
    { returnDocument: 'after', runValidators: true }
  );
  if (!data) throw errorHttp(404, 'Prodi tidak ditemukan');
  res.json(data);
};

exports.remove = async (req, res) => {
  const prodi = await Prodi.findById(req.params.id);
  if (!prodi) throw errorHttp(404, 'Prodi tidak ditemukan');

  // Prodi yang masih dipakai tidak boleh dihapus agar tidak ada referensi yatim
  const [jmlMahasiswa, jmlDosen] = await Promise.all([
    Mahasiswa.countDocuments({ prodiId: prodi._id }),
    Dosen.countDocuments({ prodiId: prodi._id }),
  ]);
  if (jmlMahasiswa || jmlDosen) {
    throw errorHttp(409, `Prodi masih dipakai oleh ${jmlMahasiswa} mahasiswa dan ${jmlDosen} dosen`);
  }

  await prodi.deleteOne();
  res.status(204).send();
};
