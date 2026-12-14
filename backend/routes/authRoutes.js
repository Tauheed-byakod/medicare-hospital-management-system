const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/login', authController.login);
router.get('/me', authenticate, authController.getMe);
router.put('/change-password', authenticate, authController.changePassword);

router.get('/users', authenticate, authorize('Administrator'), authController.listUsers);
router.post('/users', authenticate, authorize('Administrator'), authController.createUser);
router.patch('/users/:id/status', authenticate, authorize('Administrator'), authController.toggleUserStatus);

module.exports = router;
