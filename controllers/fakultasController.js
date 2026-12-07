const Fakultas = require('../models/fakultasModel');
const Prodi = require('../models/prodiModel');
const { errorHttp } = require('../middlewares/errorHandler');

// Hanya field ini yang boleh diisi dari body
function ambilData(body) {
  const { nama } = body;
  return { nama };
}

exports.getAll = async (req, res) => {
  res.json(await Fakultas.find().sort({ nama: 1 }));
};

exports.getById = async (req, res) => {
  const data = await Fakultas.findById(req.params.id);
  if (!data) throw errorHttp(404, 'Fakultas tidak ditemukan');
  res.json(data);
};

exports.create = async (req, res) => {
  const data = await Fakultas.create(ambilData(req.body));
  res.status(201).json(data);
};

exports.update = async (req, res) => {
  const data = await Fakultas.findByIdAndUpdate(
    req.params.id,
    ambilData(req.body),
    { returnDocument: 'after', runValidators: true }
  );
  if (!data) throw errorHttp(404, 'Fakultas tidak ditemukan');
  res.json(data);
};

exports.remove = async (req, res) => {
  const fakultas = await Fakultas.findById(req.params.id);
  if (!fakultas) throw errorHttp(404, 'Fakultas tidak ditemukan');

  // Fakultas yang masih memiliki prodi tidak boleh dihapus
  const jmlProdi = await Prodi.countDocuments({ fakultasId: fakultas._id });
  if (jmlProdi) throw errorHttp(409, `Fakultas masih memiliki ${jmlProdi} prodi`);

  await fakultas.deleteOne();
  res.status(204).send();
};
