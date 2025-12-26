const express = require('express');
const router = express.Router();
const { getUsers, getMe, updateAvailability, deleteUser } = require('../controllers/userController');
const { registerMember } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/').get(protect, authorize('admin'), getUsers);
router.route('/register').post(protect, authorize('admin'), registerMember);
router.route('/profile').get(protect, getMe);
router.route('/availability').put(protect, updateAvailability);
router.route('/:id').delete(protect, authorize('admin'), deleteUser);

module.exports = router;
