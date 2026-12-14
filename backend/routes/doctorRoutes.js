const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', doctorController.listDoctors);
router.get('/:id', doctorController.getDoctorById);
router.post('/', authorize('Administrator'), doctorController.createDoctor);
router.put('/:id', authorize('Administrator'), doctorController.updateDoctor);
router.delete('/:id', authorize('Administrator'), doctorController.deleteDoctor);

module.exports = router;
