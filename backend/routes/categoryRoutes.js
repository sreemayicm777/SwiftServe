const express = require('express');
const { getCategories, createCategory, deleteCategory } = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/authMiddleware');
const router = express.Router();

router.route('/').get(getCategories).post(protect, authorize('admin', 'kitchen'), createCategory);
router.route('/:id').delete(protect, authorize('admin', 'kitchen'), deleteCategory);

module.exports = router;
