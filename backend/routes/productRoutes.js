const express = require('express');
const { getProducts, createProduct, updateProduct, deleteProduct, createProductReview, getProductById } = require('../controllers/productController');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/').get(getProducts).post(protect, authorize('admin', 'kitchen'), createProduct);
router.route('/:id').get(getProductById).put(protect, authorize('admin', 'kitchen'), updateProduct).delete(protect, authorize('admin', 'kitchen'), deleteProduct);
router.route('/:id/reviews').post(protect, createProductReview);

module.exports = router;
