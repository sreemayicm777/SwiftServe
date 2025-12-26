const express = require('express');
const router = express.Router();
const {
    createBooking,
    getMyBookings,
    getAllBookings,
    updateBookingStatus,
    activateBooking,
    completeDining
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
    .post(protect, createBooking)
    .get(protect, authorize('admin'), getAllBookings);

router.route('/my')
    .get(protect, getMyBookings);

router.route('/:id/status')
    .put(protect, authorize('admin'), updateBookingStatus);

router.route('/:id/activate')
    .put(protect, activateBooking);

router.route('/:id/complete')
    .put(protect, completeDining);

module.exports = router;
