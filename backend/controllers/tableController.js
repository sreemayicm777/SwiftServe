const Table = require('../models/Table');
const Booking = require('../models/Booking');
const { getIO } = require('../socket');

// @desc    Get all tables
// @route   GET /api/tables
// @access  Private
const getTables = async (req, res) => {
    try {
        const tables = await Table.find().populate('floor', 'name').sort({ tableNo: 1 }).collation({ locale: 'en', numericOrdering: true });
        res.json(tables);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a table
// @route   POST /api/tables
// @access  Private/Admin
const createTable = async (req, res) => {
    const { tableNo, capacity, floor } = req.body;

    try {
        const tableExists = await Table.findOne({ tableNo, floor });

        if (tableExists) {
            return res.status(400).json({ message: 'Table already exists on this floor' });
        }

        const table = await Table.create({
            tableNo,
            capacity,
            floor
        });

        const io = getIO();
        io.emit('table_created', table);

        res.status(201).json(table);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update a table (e.g., status, capacity)
// @route   PUT /api/tables/:id
// @access  Private/Admin
const updateTable = async (req, res) => {
    const { tableNo, capacity, floor, status } = req.body;

    try {
        const table = await Table.findById(req.params.id);

        if (table) {
            table.tableNo = tableNo || table.tableNo;
            table.capacity = capacity || table.capacity;
            table.floor = floor || table.floor;
            table.status = status || table.status;

            const updatedTable = await table.save();
            const populatedTable = await Table.findById(updatedTable._id).populate('floor', 'name');

            const io = getIO();
            io.emit('table_updated', populatedTable);

            res.json(updatedTable);
        } else {
            res.status(404).json({ message: 'Table not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a table
// @route   DELETE /api/tables/:id
// @access  Private/Admin
const deleteTable = async (req, res) => {
    try {
        const table = await Table.findById(req.params.id);

        if (table) {
            const tableId = table._id;
            await table.deleteOne();

            const io = getIO();
            io.emit('table_deleted', tableId);

            res.json({ message: 'Table removed' });
        } else {
            res.status(404).json({ message: 'Table not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Book a table
// @route   POST /api/tables/book
// @access  Private
const bookTable = async (req, res) => {
    try {
        const { tableId } = req.body;


        // Check for existing active booking for this user
        // We exclude completed, cancelled, or rejected bookings
        const activeBooking = await Booking.findOne({
            user: req.user._id,
            status: { $nin: ['Dining Completed', 'Cancelled', 'Rejected'] },
            isActivated: true
        });

        if (activeBooking) {
            return res.status(400).json({
                message: 'You already have an active table session. Please finish your current dining session before booking another table.'
            });
        }

        // Use findOneAndUpdate with status: 'available' to ensure atomic check-and-set
        // This prevents two users from booking the same table at the same time
        const table = await Table.findOneAndUpdate(
            { _id: tableId, status: 'available' },
            { status: 'occupied' },
            { new: true }
        );

        if (!table) {
            return res.status(400).json({
                message: 'Table is no longer available. Please select another table.'
            });
        }

        // Create a Booking record for this direct occupation
        // This allows the user to see it in "My Bookings" and "Finish Dining"

        await Booking.create({
            user: req.user._id,
            table: table._id,
            guests: table.capacity, // Default to table capacity for walk-ins
            date: new Date(),
            timeSlot: 'Walk-in',
            status: 'Confirmed',
            isActivated: true,
            isCustomTable: false
        });

        const populatedTable = await Table.findById(table._id).populate('floor', 'name');
        const io = getIO();
        io.emit('table_updated', populatedTable);

        res.json(table);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getTables, createTable, updateTable, deleteTable, bookTable };
