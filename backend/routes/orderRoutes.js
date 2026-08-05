const express = require('express');
const { addOrderItems, getMyOrders, getOrders, updateOrderStatus, cancelOrder, retryRefund } = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');

const router = express.Router();

router.route('/').post(protect, addOrderItems).get(protect, admin, getOrders);
router.route('/myorders').get(protect, getMyOrders);
router.route('/:id/status').put(protect, admin, updateOrderStatus);
router.route('/:id/cancel').put(protect, cancelOrder);
router.route('/:id/refund/retry').put(protect, admin, retryRefund);
module.exports = router;
