const express = require('express');
const router = express.Router();
const { getFloors, createFloor, deleteFloor } = require('../controllers/floorController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public/Staff/User might need to see floors/tables to book? For now assuming creating/deleting is Admin only
// Viewing floors is open to authenticated users (e.g. staff/kitchen/user for booking)
router.route('/').get(protect, getFloors).post(protect, authorize('admin'), createFloor);
router.route('/:id').delete(protect, authorize('admin'), deleteFloor);

module.exports = router;
