const Floor = require('../models/Floor');
const Table = require('../models/Table');

// @desc    Get all floors
// @route   GET /api/floors
// @access  Private
const getFloors = async (req, res) => {
    try {
        const floors = await Floor.find().sort({ name: 1 });
        res.json(floors);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a floor
// @route   POST /api/floors
// @access  Private/Admin
const createFloor = async (req, res) => {
    const { name } = req.body;

    try {
        const floorExists = await Floor.findOne({ name });

        if (floorExists) {
            return res.status(400).json({ message: 'Floor already exists' });
        }

        const floor = await Floor.create({ name });
        res.status(201).json(floor);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a floor
// @route   DELETE /api/floors/:id
// @access  Private/Admin
const deleteFloor = async (req, res) => {
    try {
        const floor = await Floor.findById(req.params.id);

        if (floor) {
            await Table.deleteMany({ floor: req.params.id });
            await floor.deleteOne();
            res.json({ message: 'Floor removed' });
        } else {
            res.status(404).json({ message: 'Floor not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getFloors, createFloor, deleteFloor };
