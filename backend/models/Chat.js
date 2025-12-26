const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
    chatType: {
        type: String,
        enum: ['order_based', 'menu_inquiry', 'staff_admin'],
        required: true
    },
    participants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }],
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    lastMessage: {
        type: String,
        default: ''
    },
    lastMessageAt: {
        type: Date,
        default: Date.now
    },
    unreadCount: {
        type: Map,
        of: Number,
        default: {}
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

// Index for faster queries
chatSchema.index({ participants: 1, isActive: 1 });
chatSchema.index({ order: 1 });

module.exports = mongoose.model('Chat', chatSchema);
