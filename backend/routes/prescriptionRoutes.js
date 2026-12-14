const express = require('express');
const router = express.Router();
const prescriptionController = require('../controllers/prescriptionController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', prescriptionController.listPrescriptions);
router.post('/', prescriptionController.createPrescription);
router.delete('/:id', authorize('Administrator'), prescriptionController.deletePrescription);

module.exports = router;
