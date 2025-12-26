const express = require('express');
const router = express.Router();
const {
    createOrder,
    getOrderById,
    updateOrderStatus,
    getOrders,
    getMyOrders,
    getStaffOrders // Added getStaffOrders
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/').post(protect, authorize('user', 'staff', 'admin'), createOrder).get(protect, authorize('admin', 'kitchen', 'staff'), getOrders);
router.route('/myorders').get(protect, getMyOrders);
router.route('/staff').get(protect, authorize('staff', 'admin'), getStaffOrders); // Added new route
router.route('/:id').get(protect, getOrderById);
router.route('/:id/status').put(protect, authorize('admin', 'kitchen', 'staff'), updateOrderStatus);

module.exports = router;
