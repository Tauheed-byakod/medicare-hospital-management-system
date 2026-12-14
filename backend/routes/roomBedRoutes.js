const express = require('express');
const router = express.Router();
const roomBedController = require('../controllers/roomBedController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Rooms
router.get('/rooms', roomBedController.listRooms);
router.post('/rooms', authorize('Administrator'), roomBedController.createRoom);

// Beds
router.get('/beds', roomBedController.listBeds);
router.post('/beds', authorize('Administrator'), roomBedController.createBed);
router.patch('/beds/:id/status', roomBedController.updateBedStatus);

// Admissions & Discharges
router.get('/admissions', roomBedController.listAdmissions);
router.post('/admissions/admit', roomBedController.admitPatient);
router.post('/admissions/:id/discharge', roomBedController.dischargePatient);

module.exports = router;
