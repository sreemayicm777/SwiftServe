const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
    tableNo: {
        type: String,
        required: true
    },
    capacity: {
        type: Number,
        required: true
    },
    floor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Floor',
        required: true
    },
    status: {
        type: String,
        enum: ['available', 'occupied', 'reserved'],
        default: 'available'
    },
    isTemporary: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Table', tableSchema);
