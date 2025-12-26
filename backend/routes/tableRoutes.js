const express = require('express');
const router = express.Router();
const { getTables, createTable, updateTable, deleteTable, bookTable } = require('../controllers/tableController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
    .get(protect, getTables)
    .post(protect, authorize('admin'), createTable);

router.route('/book')
    .post(protect, bookTable);

router.route('/:id')
    .put(protect, authorize('admin', 'staff'), updateTable) // Staff might update status (occupied/available)
    .delete(protect, authorize('admin'), deleteTable);

module.exports = router;
