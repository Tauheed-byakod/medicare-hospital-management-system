const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', billingController.listBills);
router.get('/:id', billingController.getBillById);
router.post('/', billingController.createBill);
router.post('/:id/payments', billingController.recordPayment);
router.delete('/:id', authorize('Administrator'), billingController.deleteBill);

module.exports = router;
