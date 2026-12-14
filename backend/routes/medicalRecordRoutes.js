const express = require('express');
const router = express.Router();
const medicalRecordController = require('../controllers/medicalRecordController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', medicalRecordController.listMedicalRecords);
router.post('/', medicalRecordController.createMedicalRecord);
router.put('/:id', medicalRecordController.updateMedicalRecord);
router.delete('/:id', authorize('Administrator'), medicalRecordController.deleteMedicalRecord);

module.exports = router;
