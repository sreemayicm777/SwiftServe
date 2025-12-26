const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    image: {
        type: String, // URL or path to image
        required: false
    },
    type: {
        type: String,
        enum: ['veg', 'non-veg'],
        required: true,
        default: 'veg'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Category', categorySchema);
