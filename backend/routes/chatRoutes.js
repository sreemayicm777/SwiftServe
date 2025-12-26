const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
    createMenuInquiryChat,
    createStaffAdminChat,
    getUserChats,
    getChatMessages,
    sendMessage,
    markMessagesAsRead,
    closeChat,
    createAdminInternalChat,
    deleteChat,
    getUnreadChatCount
} = require('../controllers/chatController');

// Create chats
router.post('/menu-inquiry', protect, createMenuInquiryChat);
router.post('/staff-admin', protect, createStaffAdminChat);
router.post('/admin-internal', protect, createAdminInternalChat);

// Get user's chats
router.get('/', protect, getUserChats);
router.get('/unread-count', protect, getUnreadChatCount);

// Chat operations
router.get('/:id/messages', protect, getChatMessages);
router.post('/:id/messages', protect, sendMessage);
router.put('/:id/read', protect, markMessagesAsRead);
router.put('/:id/close', protect, closeChat);
router.delete('/:id', protect, deleteChat);

module.exports = router;
