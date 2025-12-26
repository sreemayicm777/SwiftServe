const Booking = require('../models/Booking');
const Table = require('../models/Table');
const Floor = require('../models/Floor');
const { getIO } = require('../socket');
const { closeOrderChats } = require('./chatController');

// @desc    Create new booking
// @route   POST /api/bookings
// @access  Private
const createBooking = async (req, res) => {
    const { guests, date, timeSlot, specialRequests, tableId, isCustomTable } = req.body;

    try {
        const booking = new Booking({
            user: req.user._id,
            guests,
            date,
            timeSlot,
            specialRequests,
            table: tableId || null,
            isCustomTable: isCustomTable || false,
            status: 'Pending'
        });

        const createdBooking = await booking.save();

        // Notify Admins with detailed booking info
        getIO().to('admin').emit('new_reservation', {
            id: createdBooking._id,
            guest: req.user.name,
            guestEmail: req.user.email,
            guests: guests,
            date: date,
            timeSlot: timeSlot,
            specialRequests: specialRequests,
            isCustomTable: isCustomTable
        });

        res.status(201).json(createdBooking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get logged in user bookings
// @route   GET /api/bookings/my
// @access  Private
const getMyBookings = async (req, res) => {
    try {
        const pageSize = Number(req.query.limit) || 8;
        const page = Number(req.query.page) || 1;

        const count = await Booking.countDocuments({ user: req.user._id });
        const bookings = await Booking.find({ user: req.user._id })
            .populate('table', 'tableNo')
            .sort({ date: -1, timeSlot: 1 })
            .limit(pageSize)
            .skip(pageSize * (page - 1));

        res.json({ bookings, page, pages: Math.ceil(count / pageSize), total: count });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all bookings (Admin only)
// @route   GET /api/bookings
// @access  Private/Admin
const getAllBookings = async (req, res) => {
    try {
        const pageSize = Number(req.query.limit) || 12;
        const page = Number(req.query.page) || 1;

        const keyword = req.query.keyword
            ? {
                $or: [
                    { specialRequests: { $regex: req.query.keyword, $options: 'i' } }
                ]
            }
            : {};

        // Date search if applicable
        if (req.query.date) {
            keyword.date = req.query.date;
        }

        const count = await Booking.countDocuments({ ...keyword });
        const bookings = await Booking.find({ ...keyword })
            .populate('user', 'name email')
            .populate('table', 'tableNo')
            .sort({ date: -1, status: 1 })
            .limit(pageSize)
            .skip(pageSize * (page - 1));

        res.json({ bookings, page, pages: Math.ceil(count / pageSize), total: count });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update booking status and assign table (Admin only)
// @route   PUT /api/bookings/:id/status
// @access  Private/Admin
const updateBookingStatus = async (req, res) => {
    const { status, tableId, createDynamicTable } = req.body;

    try {
        const booking = await Booking.findById(req.params.id).populate('user');

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        booking.status = status || booking.status;

        if (createDynamicTable) {
            // Find a floor to put this table on
            const floor = await Floor.findOne({});
            if (!floor) {
                return res.status(400).json({ message: 'No floor found to place temporary table' });
            }

            const tempTable = new Table({
                tableNo: `C-${booking.user.name.split(' ')[0]}-${Math.floor(Math.random() * 1000)}`,
                capacity: booking.guests,
                floor: floor._id,
                status: 'reserved',
                isTemporary: true
            });

            const savedTable = await tempTable.save();
            booking.table = savedTable._id;
        } else if (tableId) {
            booking.table = tableId;
        }

        const updatedBooking = await booking.save();

        // Notify User
        getIO().to(booking.user._id.toString()).emit('booking_status_update', {
            id: updatedBooking._id,
            status: updatedBooking.status,
            userId: booking.user._id
        });


        // Notify Admins about status change
        if (status === 'Confirmed') {
            getIO().to('admin').emit('booking_confirmed', {
                id: updatedBooking._id,
                guest: booking.user.name,
                guests: booking.guests,
                date: booking.date,
                timeSlot: booking.timeSlot,
                tableNo: tableId ? 'Assigned' : (createDynamicTable ? 'Dynamic' : 'None')
            });
        } else if (status === 'Rejected') {
            getIO().to('admin').emit('booking_rejected', {
                id: updatedBooking._id,
                guest: booking.user.name,
                date: booking.date
            });
        } else if (status === 'Cancelled') {
            getIO().to('admin').emit('booking_cancelled', {
                id: updatedBooking._id,
                guest: booking.user.name,
                date: booking.date
            });
        }

        res.json(updatedBooking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Activate booking (Check in and order)
// @route   PUT /api/bookings/:id/activate
// @access  Private
const activateBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id).populate('table');

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        if (booking.user.toString() !== req.user._id.toString()) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        if (booking.status !== 'Confirmed') {
            return res.status(400).json({ message: 'Booking must be confirmed to activate' });
        }

        if (!booking.table) {
            return res.status(400).json({ message: 'No table assigned to this booking yet' });
        }

        // Mark table as occupied
        await Table.findByIdAndUpdate(booking.table._id, { status: 'occupied' });

        booking.isActivated = true;
        await booking.save();

        // Notify Admins about check-in
        const populatedBooking = await Booking.findById(booking._id).populate('user', 'name');
        getIO().to('admin').emit('booking_activated', {
            id: booking._id,
            guest: populatedBooking.user.name,
            tableNo: booking.table.tableNo,
            guests: booking.guests
        });

        res.json({
            message: 'Booking activated successfully',
            table: booking.table
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Complete dining session (Release table)
// @route   PUT /api/bookings/:id/complete
// @access  Private
const completeDining = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id).populate('table');

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Allow Admin OR the User who created the booking
        if (req.user.role !== 'admin' && booking.user.toString() !== req.user._id.toString()) {
            return res.status(401).json({ message: 'Not authorized to complete this dining session' });
        }

        if (booking.table) {
            if (booking.table.isTemporary) {
                await Table.findByIdAndDelete(booking.table._id);
            } else {
                await Table.findByIdAndUpdate(booking.table._id, { status: 'available' });
            }
        }

        booking.status = 'Dining Completed';
        await booking.save();

        // Close all order-based chats for this user
        await closeOrderChats(booking.user);

        // Notify Admins about completion
        const populatedBooking = await Booking.findById(booking._id).populate('user', 'name');
        getIO().to('admin').emit('booking_completed', {
            id: booking._id,
            guest: populatedBooking.user.name,
            tableNo: booking.table?.tableNo || 'N/A'
        });

        res.json({ message: 'Dining session completed and table released' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createBooking,
    getMyBookings,
    getAllBookings,
    updateBookingStatus,
    activateBooking,
    completeDining
};
