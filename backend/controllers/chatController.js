const Chat = require('../models/Chat');
const Message = require('../models/Message');
const User = require('../models/User');
const { getIO } = require('../socket');

// @desc    Create menu inquiry chat (User -> Available Staff)
// @route   POST /api/chats/menu-inquiry
// @access  Private (User only)
const createMenuInquiryChat = async (req, res) => {
    try {
        if (req.user.role !== 'user') {
            return res.status(403).json({ message: 'Only users can create menu inquiry chats' });
        }

        // Find all available staff members
        const availableStaffList = await User.find({ role: 'staff', isAvailable: true });

        if (availableStaffList.length === 0) {
            return res.status(404).json({ message: 'No staff members available at the moment. Please try again later.' });
        }

        // Pick a random staff member
        const randomIndex = Math.floor(Math.random() * availableStaffList.length);
        const availableStaff = availableStaffList[randomIndex];

        // Check if there's already an active menu inquiry chat between these users
        const existingChat = await Chat.findOne({
            chatType: 'menu_inquiry',
            participants: { $all: [req.user._id, availableStaff._id] },
            isActive: true
        });

        if (existingChat) {
            const populatedExisting = await Chat.findById(existingChat._id).populate('participants', 'name email role');
            return res.json(populatedExisting);
        }

        // Create new chat
        const chat = new Chat({
            chatType: 'menu_inquiry',
            participants: [req.user._id, availableStaff._id],
            createdBy: req.user._id,
            unreadCount: {
                [req.user._id]: 0,
                [availableStaff._id]: 0
            }
        });

        await chat.save();

        // Notify staff member
        getIO().to(availableStaff._id.toString()).emit('new_chat', {
            chatId: chat._id,
            type: 'menu_inquiry',
            from: req.user.name
        });

        const populatedChat = await Chat.findById(chat._id).populate('participants', 'name email role');
        res.status(201).json(populatedChat);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create staff/kitchen to admin chat
// @route   POST /api/chats/staff-admin
// @access  Private (Staff/Kitchen only)
const createStaffAdminChat = async (req, res) => {
    try {
        if (req.user.role !== 'staff' && req.user.role !== 'kitchen') {
            return res.status(403).json({ message: 'Only staff and kitchen can create admin chats' });
        }

        // Find an admin
        const admin = await User.findOne({ role: 'admin' });

        if (!admin) {
            return res.status(404).json({ message: 'No admin available' });
        }

        // Check if there's already an active chat between these users
        const existingChat = await Chat.findOne({
            chatType: 'staff_admin',
            participants: { $all: [req.user._id, admin._id] },
            isActive: true
        });

        if (existingChat) {
            const populatedExisting = await Chat.findById(existingChat._id).populate('participants', 'name email role');
            return res.json(populatedExisting);
        }

        // Create new chat
        const chat = new Chat({
            chatType: 'staff_admin',
            participants: [req.user._id, admin._id],
            createdBy: req.user._id,
            unreadCount: {
                [req.user._id]: 0,
                [admin._id]: 0
            }
        });

        await chat.save();

        // Notify admin
        getIO().to(admin._id.toString()).emit('new_chat', {
            chatId: chat._id,
            type: 'staff_admin',
            from: req.user.name,
            role: req.user.role
        });

        const populatedChat = await Chat.findById(chat._id).populate('participants', 'name email role');
        res.status(201).json(populatedChat);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create admin to staff/kitchen internal chat
// @route   POST /api/chats/admin-internal
// @access  Private (Admin only)
const createAdminInternalChat = async (req, res) => {
    const { targetRole } = req.body;

    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only admins can initiate internal chats' });
        }

        if (!targetRole || (targetRole !== 'staff' && targetRole !== 'kitchen')) {
            return res.status(400).json({ message: 'Valid target role (staff or kitchen) is required' });
        }

        // Find all users of the target role
        const targetUsers = await User.find({ role: targetRole });

        if (targetUsers.length === 0) {
            return res.status(404).json({ message: `No ${targetRole} members found` });
        }

        // Check if there's already an active "team" chat for this role
        const existingChat = await Chat.findOne({
            chatType: 'staff_admin',
            participants: { $all: [req.user._id, ...targetUsers.map(u => u._id)] },
            isActive: true
        });

        if (existingChat) {
            const populatedExisting = await Chat.findById(existingChat._id).populate('participants', 'name email role');
            return res.json(populatedExisting);
        }

        // Create participants array: Admin + all members of that role
        const participants = [req.user._id, ...targetUsers.map(u => u._id)];

        // Create new chat
        const chat = new Chat({
            chatType: 'staff_admin',
            participants,
            createdBy: req.user._id,
            unreadCount: participants.reduce((acc, p) => {
                acc[p.toString()] = 0;
                return acc;
            }, {})
        });

        await chat.save();

        // Notify all target users
        targetUsers.forEach(u => {
            getIO().to(u._id.toString()).emit('new_chat', {
                chatId: chat._id,
                type: 'staff_admin',
                from: req.user.name,
                role: req.user.role
            });
        });

        const populatedChat = await Chat.findById(chat._id).populate('participants', 'name email role');
        res.status(201).json(populatedChat);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all chats for logged-in user
// @route   GET /api/chats
// @access  Private
const getUserChats = async (req, res) => {
    try {
        const chats = await Chat.find({
            participants: req.user._id
        })
            .populate('participants', 'name email role')
            .populate('order', 'orderItems status')
            .sort({ lastMessageAt: -1 });

        res.json(chats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get messages for a specific chat
// @route   GET /api/chats/:id/messages
// @access  Private
const getChatMessages = async (req, res) => {
    try {
        const chat = await Chat.findById(req.params.id);

        if (!chat) {
            return res.status(404).json({ message: 'Chat not found' });
        }

        // Check if user is a participant
        if (!chat.participants.some(p => p._id.toString() === req.user._id.toString())) {
            return res.status(403).json({ message: 'Not authorized to view this chat' });
        }

        // Filtering for staff/kitchen in internal chats
        let query = { chat: req.params.id };
        if (chat.chatType === 'staff_admin' && req.user.role !== 'admin') {
            query.$or = [
                { sender: req.user._id }, // My messages
                { isBroadcast: true },    // Broadcast messages
                { mentionedUsers: req.user._id } // Messages where I am mentioned
            ];
        }

        const messages = await Message.find(query)
            .populate('sender', 'name role')
            .sort({ createdAt: 1 });

        res.json(messages);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Send a message in a chat
// @route   POST /api/chats/:id/messages
// @access  Private
const sendMessage = async (req, res) => {
    const { content } = req.body;

    try {
        const chat = await Chat.findById(req.params.id).populate('participants', 'name email role');

        if (!chat) {
            return res.status(404).json({ message: 'Chat not found' });
        }

        // Check if user is a participant
        if (!chat.participants.some(p => p._id.toString() === req.user._id.toString())) {
            return res.status(403).json({ message: 'Not authorized to send messages in this chat' });
        }

        // Check if chat is active
        if (!chat.isActive) {
            return res.status(400).json({ message: 'This chat has been closed' });
        }

        // Parse mentions if admin
        let mentionedUserIds = [];
        let isBroadcast = true;

        if (req.user.role === 'admin' && chat.chatType === 'staff_admin') {
            const mentionRegex = /@(\w+)/g;
            const matches = content.match(mentionRegex);

            if (matches) {
                const mentionedNames = matches.map(m => m.slice(1).toLowerCase());
                const mentionedParticipants = chat.participants.filter(p =>
                    mentionedNames.includes(p.name.split(' ')[0].toLowerCase()) ||
                    mentionedNames.includes(p.name.replace(/\s/g, '').toLowerCase())
                );

                if (mentionedParticipants.length > 0) {
                    mentionedUserIds = mentionedParticipants.map(p => p._id);
                    isBroadcast = false;
                }
            }
        }

        // Create message
        const message = new Message({
            chat: chat._id,
            sender: req.user._id,
            content,
            readBy: [req.user._id],
            mentionedUsers: mentionedUserIds,
            isBroadcast
        });

        await message.save();

        // Update chat's last message
        chat.lastMessage = content;
        chat.lastMessageAt = new Date();

        // Increment unread count for other participants
        chat.participants.forEach(participant => {
            const pId = participant._id.toString();
            if (pId !== req.user._id.toString()) {
                // For targeted messages, only increment for mentioned users
                if (!isBroadcast && !mentionedUserIds.some(mId => mId.toString() === pId)) {
                    return;
                }
                const currentCount = chat.unreadCount.get(pId) || 0;
                chat.unreadCount.set(pId, currentCount + 1);
            }
        });

        await chat.save();

        // Populate sender info
        const populatedMessage = await Message.findById(message._id).populate('sender', 'name role');

        // Emit to participants
        chat.participants.forEach(participant => {
            const pId = participant._id.toString();
            if (pId !== req.user._id.toString()) {
                // If not broadcast, only emit to mentioned users
                if (!isBroadcast && !mentionedUserIds.some(mId => mId.toString() === pId)) {
                    return;
                }

                getIO().to(pId).emit('message_received', {
                    chatId: chat._id,
                    message: populatedMessage,
                    from: req.user.name
                });
            }
        });

        res.status(201).json(populatedMessage);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Mark messages as read
// @route   PUT /api/chats/:id/read
// @access  Private
const markMessagesAsRead = async (req, res) => {
    try {
        const chat = await Chat.findById(req.params.id);

        if (!chat) {
            return res.status(404).json({ message: 'Chat not found' });
        }

        // Check if user is a participant
        if (!chat.participants.includes(req.user._id)) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        // Mark all messages in this chat as read by this user
        await Message.updateMany(
            {
                chat: req.params.id,
                sender: { $ne: req.user._id },
                readBy: { $ne: req.user._id }
            },
            { $addToSet: { readBy: req.user._id } }
        );

        // Reset unread count for this user
        chat.unreadCount.set(req.user._id.toString(), 0);
        await chat.save();

        res.json({ message: 'Messages marked as read' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Close a chat
// @route   PUT /api/chats/:id/close
// @access  Private
const closeChat = async (req, res) => {
    try {
        const chat = await Chat.findById(req.params.id).populate('participants', 'name');

        if (!chat) {
            return res.status(404).json({ message: 'Chat not found' });
        }

        // Check if user is a participant
        if (!chat.participants.some(p => p._id.toString() === req.user._id.toString())) {
            return res.status(403).json({ message: 'Not authorized to close this chat' });
        }

        // Order-based chats can only be closed by system (auto-close)
        if (chat.chatType === 'order_based') {
            return res.status(400).json({ message: 'Order-based chats are automatically closed when dining completes' });
        }

        chat.isActive = false;
        await chat.save();

        // Notify all participants
        chat.participants.forEach(participant => {
            getIO().to(participant._id.toString()).emit('chat_closed', {
                chatId: chat._id,
                closedBy: req.user.name
            });
        });

        res.json({ message: 'Chat closed successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create order-based chat (called internally when order is created)
// @route   Internal function
// @access  Internal
const createOrderChat = async (orderId, userId) => {
    try {
        // Find kitchen users
        const kitchenUsers = await User.find({ role: 'kitchen' });

        if (kitchenUsers.length === 0) {
            console.error('No kitchen users found for order chat');
            return null;
        }

        // Create participants array (user + all kitchen staff)
        const participants = [userId, ...kitchenUsers.map(k => k._id)];

        // Create chat
        const chat = new Chat({
            chatType: 'order_based',
            participants,
            order: orderId,
            createdBy: userId,
            unreadCount: participants.reduce((acc, p) => {
                acc[p.toString()] = 0;
                return acc;
            }, {})
        });

        await chat.save();

        // Notify kitchen users
        kitchenUsers.forEach(kitchen => {
            getIO().to(kitchen._id.toString()).emit('new_chat', {
                chatId: chat._id,
                type: 'order_based',
                orderId: orderId
            });
        });

        return chat;
    } catch (error) {
        console.error('Error creating order chat:', error);
        return null;
    }
};

// @desc    Close order-based chats (called when dining completes)
// @route   Internal function
// @access  Internal
const closeOrderChats = async (userId) => {
    try {
        // Find all active order-based chats for this user
        const chats = await Chat.find({
            chatType: 'order_based',
            participants: userId,
            isActive: true
        }).populate('participants', 'name');

        // Close all chats
        for (const chat of chats) {
            chat.isActive = false;
            await chat.save();

            // Notify all participants
            chat.participants.forEach(participant => {
                getIO().to(participant._id.toString()).emit('chat_closed', {
                    chatId: chat._id,
                    reason: 'Dining session completed'
                });
            });
        }

        return chats.length;
    } catch (error) {
        console.error('Error closing order chats:', error);
        return 0;
    }
};

// @desc    Delete a chat
// @route   DELETE /api/chats/:id
// @access  Private
const deleteChat = async (req, res) => {
    try {
        const chat = await Chat.findById(req.params.id);

        if (!chat) {
            return res.status(404).json({ message: 'Chat not found' });
        }

        // Only participants or admins can delete
        const isParticipant = chat.participants.some(p => p.toString() === req.user._id.toString());
        const isAdmin = req.user.role === 'admin';

        if (!isParticipant && !isAdmin) {
            return res.status(403).json({ message: 'Not authorized to delete this chat' });
        }

        // Delete all messages associated with this chat
        await Message.deleteMany({ chat: req.params.id });

        // Delete the chat
        await Chat.findByIdAndDelete(req.params.id);

        // Notify participants via socket
        chat.participants.forEach(participant => {
            getIO().to(participant.toString()).emit('chat_deleted', {
                chatId: chat._id
            });
        });

        res.json({ message: 'Chat and all associated messages deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get total unread chat count for a user
// @route   GET /api/chats/unread-count
// @access  Private
const getUnreadChatCount = async (req, res) => {
    try {
        const chats = await Chat.find({
            participants: req.user._id,
            isActive: true
        });

        const totalUnread = chats.reduce((acc, chat) => {
            const count = chat.unreadCount.get(req.user._id.toString()) || 0;
            return acc + count;
        }, 0);

        res.json({ totalUnread });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createMenuInquiryChat,
    createStaffAdminChat,
    getUserChats,
    getChatMessages,
    sendMessage,
    markMessagesAsRead,
    closeChat,
    createOrderChat,
    closeOrderChats,
    createAdminInternalChat,
    deleteChat,
    getUnreadChatCount
};
