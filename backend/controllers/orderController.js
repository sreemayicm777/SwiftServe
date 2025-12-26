const Order = require('../models/Order');
const User = require('../models/User');
const Table = require('../models/Table');
const { getIO } = require('../socket');
const { createOrderChat } = require('./chatController');

const assignStaffToReadyOrder = async (staffId) => {
    // Find the oldest unassigned 'Ready' order
    const nextOrder = await Order.findOne({
        status: 'Ready',
        assignedStaff: { $exists: false }
    }).sort({ updatedAt: 1 });

    if (nextOrder) {
        nextOrder.assignedStaff = staffId;
        await nextOrder.save();

        // Update staff availability to false
        const staff = await User.findById(staffId);
        if (staff) {
            staff.isAvailable = false;
            await staff.save();
        }
        return true;
    }
    return false;
};

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
    const {
        orderItems,
        totalPrice,
        paymentType,
        table
    } = req.body;

    if (orderItems && orderItems.length === 0) {
        res.status(400).json({ message: 'No order items' });
        return;
    } else {
        const order = new Order({
            user: req.user._id,
            orderItems,
            totalPrice,
            paymentType: paymentType || 'Cash',
            paymentStatus: paymentType === 'Online' ? 'Paid' : 'Pending',
            status: 'Pending',
            table
        });

        const createdOrder = await order.save();

        // Create order-based chat with kitchen
        await createOrderChat(createdOrder._id, req.user._id);

        // Notify Kitchen
        getIO().to('kitchen').emit('new_order', {
            id: createdOrder._id,
            table: table,
            totalPrice: totalPrice
        });

        res.status(201).json(createdOrder);
    }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res) => {
    const order = await Order.findById(req.params.id)
        .populate('user', 'name email')
        .populate('assignedStaff', 'name email')
        .populate('table', 'tableNo');

    if (order) {
        res.json(order);
    } else {
        res.status(404).json({ message: 'Order not found' });
    }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = async (req, res) => {
    const order = await Order.findById(req.params.id);
    const User = require('../models/User'); // Import User modely inside if not globally available

    if (order) {
        const previousStatus = order.status;
        order.status = req.body.status || order.status;

        // Auto-assign staff when ready
        if (order.status === 'Ready' && previousStatus !== 'Ready') {
            const availableStaffList = await User.find({ role: 'staff', isAvailable: true });
            if (availableStaffList.length > 0) {
                const randomIndex = Math.floor(Math.random() * availableStaffList.length);
                const assignedStaff = availableStaffList[randomIndex];
                order.assignedStaff = assignedStaff._id;
                assignedStaff.isAvailable = false;
                await assignedStaff.save();
            }
        }

        // Release staff when completed or cancelled
        if (['Completed', 'Cancelled'].includes(order.status) && !['Completed', 'Cancelled'].includes(previousStatus)) {
            // Set payment status to Paid upon completion if it was Cash
            if (order.status === 'Completed' && order.paymentType === 'Cash') {
                order.paymentStatus = 'Paid';
            }

            if (order.assignedStaff) {
                const staffId = order.assignedStaff;
                const staff = await User.findById(staffId);
                if (staff) {
                    staff.isAvailable = true;
                    await staff.save();

                    // Immediately try to assign this newly freed staff to another ready order
                    await assignStaffToReadyOrder(staffId);
                }
            }
        }

        const updatedOrder = await order.save();

        // Fetch staff name if assigned
        let staffName = null;
        if (updatedOrder.assignedStaff) {
            const staff = await User.findById(updatedOrder.assignedStaff);
            if (staff) staffName = staff.name;
        }

        // Notify User of any status update
        getIO().to(order.user.toString()).emit('order_status_update', {
            id: updatedOrder._id,
            status: updatedOrder.status,
            staffName: staffName,
            userId: order.user
        });


        // Notify Staff if order is Ready
        if (updatedOrder.status === 'Ready' && previousStatus !== 'Ready') {
            const io = getIO();
            // General notification to all staff
            io.to('staff').emit('order_ready', {
                id: updatedOrder._id,
                table: updatedOrder.table,
                staffName: staffName
            });

            // Targeted notification to assigned staff
            if (updatedOrder.assignedStaff) {
                io.to(updatedOrder.assignedStaff.toString()).emit('order_assigned', {
                    id: updatedOrder._id,
                    table: updatedOrder.table,
                    message: `Order #${updatedOrder._id.toString().slice(-6)} has been assigned to you.`
                });
            }
        }

        // Notify Kitchen of any changes
        const io = getIO();
        io.to('kitchen').emit('order_updated', {
            id: updatedOrder._id,
            status: updatedOrder.status,
            assignedStaff: staffName
        });

        if (updatedOrder.status === 'Cancelled') {
            io.to('kitchen').emit('order_cancelled', {
                id: updatedOrder._id,
                reason: 'Order cancelled by user/admin'
            });
        }


        res.json(updatedOrder);
    } else {
        res.status(404).json({ message: 'Order not found' });
    }
};

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private/Admin
const getOrders = async (req, res) => {
    try {
        const pageSize = Number(req.query.limit) || 12;
        const page = Number(req.query.page) || 1;

        const keyword = req.query.keyword
            ? {
                _id: req.query.keyword.match(/^[0-9a-fA-F]{24}$/) ? req.query.keyword : undefined
            }
            : {};

        // Remove undefined keys
        Object.keys(keyword).forEach(key => keyword[key] === undefined && delete keyword[key]);

        const count = await Order.countDocuments({ ...keyword });
        const orders = await Order.find({ ...keyword })
            .populate('user', 'id name')
            .populate('assignedStaff', 'id name')
            .populate('table', 'tableNo')
            .sort({ createdAt: -1 })
            .limit(pageSize)
            .skip(pageSize * (page - 1));

        res.json({ orders, page, pages: Math.ceil(count / pageSize), total: count });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/myorders
// @access  Private
const getMyOrders = async (req, res) => {
    try {
        const pageSize = Number(req.query.limit) || 10;
        const page = Number(req.query.page) || 1;

        const count = await Order.countDocuments({ user: req.user._id });
        const orders = await Order.find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .limit(pageSize)
            .skip(pageSize * (page - 1));

        res.json({ orders, page, pages: Math.ceil(count / pageSize), total: count });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get orders assigned to staff
// @route   GET /api/orders/staff
// @access  Private/Staff
const getStaffOrders = async (req, res) => {
    try {
        const pageSize = Number(req.query.limit) || 12;
        const page = Number(req.query.page) || 1;

        const count = await Order.countDocuments({ assignedStaff: req.user._id });
        const orders = await Order.find({ assignedStaff: req.user._id })
            .populate('user', 'id name')
            .populate('table', 'tableNo')
            .sort({ updatedAt: -1 })
            .limit(pageSize)
            .skip(pageSize * (page - 1));

        res.json({ orders, page, pages: Math.ceil(count / pageSize), total: count });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createOrder,
    getOrderById,
    updateOrderStatus,
    getOrders,
    getMyOrders,
    getStaffOrders,
    assignStaffToReadyOrder
};
