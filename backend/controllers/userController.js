const User = require('../models/User');

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res) => {
    try {
        const pageSize = Number(req.query.limit) || 12;
        const page = Number(req.query.page) || 1;

        const role = req.query.role;
        const keyword = req.query.keyword
            ? {
                $or: [
                    { name: { $regex: req.query.keyword, $options: 'i' } },
                    { email: { $regex: req.query.keyword, $options: 'i' } }
                ]
            }
            : {};

        const query = role ? { role, ...keyword } : { ...keyword };

        const count = await User.countDocuments(query);
        const users = await User.find(query)
            .select('-password')
            .limit(pageSize)
            .skip(pageSize * (page - 1));

        res.json({ users, page, pages: Math.ceil(count / pageSize), total: count });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get current user profile
// @route   GET /api/users/profile
// @access  Private
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update user availability
// @route   PUT /api/users/availability
// @access  Private
const updateAvailability = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        const Order = require('../models/Order');

        if (user) {
            const requestedAvailability = req.body.isAvailable !== undefined ? req.body.isAvailable : !user.isAvailable;

            // If staff is trying to become available but has an active delivery
            if (user.role === 'staff' && requestedAvailability === true) {
                const activeDelivery = await Order.findOne({
                    assignedStaff: user._id,
                    status: 'Ready'
                });

                if (activeDelivery) {
                    return res.status(400).json({
                        message: 'Cannot mark as Available while you have an active delivery. Please complete your delivery first.'
                    });
                }
            }

            user.isAvailable = requestedAvailability;
            await user.save();

            // If staff marked themselves as available, try to assign a ready order immediately
            if (user.role === 'staff' && user.isAvailable) {
                const { assignStaffToReadyOrder } = require('./orderController');
                await assignStaffToReadyOrder(user._id);
            }

            res.json({ isAvailable: user.isAvailable });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete user (Admin only, except 'user' role)
// @route   DELETE /api/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (user) {
            // Check if user is a regular customer
            if (user.role === 'user') {
                return res.status(403).json({ message: 'Customer accounts cannot be deleted from here' });
            }

            // Prevent self-deletion if needed (optional but recommended)
            if (user._id.toString() === req.user._id.toString()) {
                return res.status(400).json({ message: 'You cannot delete yourself' });
            }

            await User.findByIdAndDelete(req.params.id);
            res.json({ message: 'User removed' });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getUsers, getMe, updateAvailability, deleteUser };
