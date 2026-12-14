const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', staffController.listStaff);
router.post('/', authorize('Administrator'), staffController.createStaff);
router.put('/:id', authorize('Administrator'), staffController.updateStaff);
router.delete('/:id', authorize('Administrator'), staffController.deleteStaff);

module.exports = router;
