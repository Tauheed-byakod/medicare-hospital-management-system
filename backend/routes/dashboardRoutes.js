const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/stats', dashboardController.getDashboardStats);
router.get('/search', dashboardController.globalSearch);

module.exports = router;
