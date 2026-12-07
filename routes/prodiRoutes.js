const express = require('express');
const router = express.Router();
const prodiController = require('../controllers/prodiController');
const verifyToken = require('../middlewares/verifyToken');
const hanyaRole = require('../middlewares/hanyaRole');

router.get('/', prodiController.getAll);
router.get('/:id', prodiController.getById);
router.post('/', verifyToken, hanyaRole('admin'), prodiController.create);
router.put('/:id', verifyToken, hanyaRole('admin'), prodiController.update);
router.delete('/:id', verifyToken, hanyaRole('admin'), prodiController.remove);

module.exports = router;
