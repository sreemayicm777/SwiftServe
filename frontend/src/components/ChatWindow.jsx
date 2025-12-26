import { useEffect, useRef, useState } from 'react';
import { Send, X, Trash2 } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

const ChatWindow = ({ chat, onClose, onDeleteChat }) => {
    const { user } = useAuth();
    const { socket, showModal, showConfirm, refreshUnreadCount } = useNotification();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [typingUser, setTypingUser] = useState('');
    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [suggestionIndex, setSuggestionIndex] = useState(0);
    const [mentionSearch, setMentionSearch] = useState('');

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (chat) {
            fetchMessages();
            markAsRead();

            // Join chat room
            if (socket) {
                socket.emit('join_chat', chat._id);

                // Listen for new messages
                socket.on('message_received', handleNewMessage);
                socket.on('user_typing', handleUserTyping);
                socket.on('user_stop_typing', handleStopTyping);
                socket.on('chat_closed', handleChatClosed);
            }

            return () => {
                if (socket) {
                    socket.emit('leave_chat', chat._id);
                    socket.off('message_received', handleNewMessage);
                    socket.off('user_typing', handleUserTyping);
                    socket.off('user_stop_typing', handleStopTyping);
                    socket.off('chat_closed', handleChatClosed);
                }
            };
        }
    }, [chat, socket]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleNewMessage = (data) => {
        if (data.chatId === chat._id) {
            setMessages(prev => [...prev, data.message]);
            markAsRead();
        }
    };

    const handleUserTyping = (data) => {
        setTypingUser(data.userName);
        setIsTyping(true);
    };

    const handleStopTyping = () => {
        setIsTyping(false);
        setTypingUser('');
    };

    const handleChatClosed = (data) => {
        if (data.chatId === chat._id) {
            showModal({ title: 'Chat Closed', message: data.reason || `This chat session has been closed by ${data.closedBy}.`, type: 'info' });
            onClose();
        }
    };

    const fetchMessages = async () => {
        try {
            const { data } = await api.get(`/chats/${chat._id}/messages`);
            setMessages(data);
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    const markAsRead = async () => {
        try {
            await api.put(`/chats/${chat._id}/read`);
            refreshUnreadCount();
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        try {
            const { data } = await api.post(`/chats/${chat._id}/messages`, {
                content: newMessage
            });
            setMessages(prev => [...prev, data]);
            setNewMessage('');

            // Stop typing indicator
            if (socket) {
                socket.emit('stop_typing', { chatId: chat._id });
            }
        } catch (error) {
            if (error.response?.data?.message) {
                showModal({ title: 'Message Error', message: error.response.data.message, type: 'danger' });
            }
        }
    };

    const handleTyping = () => {
        if (socket && !typingTimeoutRef.current) {
            socket.emit('typing', { chatId: chat._id, userName: user.name });
        }

        // Clear existing timeout
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        // Set new timeout
        typingTimeoutRef.current = setTimeout(() => {
            if (socket) {
                socket.emit('stop_typing', { chatId: chat._id });
            }
            typingTimeoutRef.current = null;
        }, 1000);
    };

    const handleInputChange = (e) => {
        const val = e.target.value;
        setNewMessage(val);
        handleTyping();

        // Mention logic
        if (chat.chatType === 'staff_admin' || chat.chatType === 'order_based') {
            const cursorPosition = e.target.selectionStart;
            const textBeforeCursor = val.slice(0, cursorPosition);

            // Find the start of the current word being typed
            const words = textBeforeCursor.split(/\s/);
            const lastWord = words[words.length - 1];

            if (lastWord.startsWith('@')) {
                const query = lastWord.slice(1).toLowerCase();

                const filtered = chat.participants.filter(p => {
                    if (!p) return false;

                    // Handle both populated object and direct ID string
                    const isObject = typeof p === 'object' && p !== null;
                    const pId = isObject ? p._id?.toString() : p.toString();
                    const currentUserId = user?._id?.toString();

                    if (pId === currentUserId) return false;

                    // If not populated, we can't search by name/role
                    if (!isObject || !p.name) return false;

                    return p.name.toLowerCase().includes(query) ||
                        p.role?.toLowerCase().includes(query);
                });

                if (filtered.length > 0) {
                    setSuggestions(filtered);
                    setShowSuggestions(true);
                    setSuggestionIndex(0);
                } else {
                    setShowSuggestions(false);
                }
            } else {
                setShowSuggestions(false);
            }
        }
    };

    const handleKeyDown = (e) => {
        if (showSuggestions) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSuggestionIndex(prev => (prev + 1) % suggestions.length);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSuggestionIndex(prev => (prev - 1 + suggestions.length) % suggestions.length);
            } else if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                selectMention(suggestions[suggestionIndex]);
            } else if (e.key === 'Escape') {
                setShowSuggestions(false);
            }
        }
    };

    const selectMention = (targetUser) => {
        const lastAt = newMessage.lastIndexOf('@');
        const textBefore = newMessage.slice(0, lastAt);
        const textAfter = newMessage.slice(newMessage.indexOf(' ', lastAt) === -1 ? newMessage.length : newMessage.indexOf(' ', lastAt));

        const firstName = targetUser.name.split(' ')[0];
        setNewMessage(`${textBefore}@${firstName} ${textAfter.trim()}`);
        setShowSuggestions(false);
    };

    const handleCloseChat = async () => {
        showConfirm({
            title: 'Close Chat',
            message: 'Are you sure you want to close this chat session? This action will mark the conversation as resolved.',
            type: 'warning',
            confirmLabel: 'Close Now',
            onConfirm: async () => {
                try {
                    await api.put(`/chats/${chat._id}/close`);
                    onClose();
                } catch (error) {
                    showModal({ title: 'Error', message: error.response?.data?.message || 'Failed to close chat.', type: 'danger' });
                }
            }
        });
    };

    const handleDeleteChat = async () => {
        onDeleteChat();
    };

    const getOtherParticipant = () => {
        if (!chat) return null;
        return chat.participants.find(p => p._id !== user._id);
    };

    if (!chat) {
        return (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
                <p className="text-gray-400 font-medium">Select a chat to start messaging</p>
            </div>
        );
    }

    const otherParticipant = getOtherParticipant();

    return (
        <div className="flex-1 flex flex-col bg-white">
            {/* Chat Header */}
            <div className="bg-gradient-to-r from-brand-red to-red-600 text-white p-4 flex justify-between items-center shadow-lg">
                <div>
                    <h3 className="font-black text-lg">
                        {chat.chatType === 'staff_admin'
                            ? (chat.participants.length > 2
                                ? (otherParticipant?.role === 'kitchen' ? 'Kitchen Team' : 'Staff Team')
                                : `${otherParticipant?.name || 'Admin'} (${otherParticipant?.role || 'staff'})`)
                            : (otherParticipant?.name || 'Chat')}
                    </h3>
                    <p className="text-xs opacity-90">
                        {chat.chatType === 'order_based' ? 'Order Chat' :
                            chat.chatType === 'menu_inquiry' ? 'Menu Inquiry' :
                                'Internal Communication'}
                        {!chat.isActive && ' (Closed)'}
                    </p>
                </div>
                <div className="flex gap-2">
                    {chat.isActive && chat.chatType !== 'order_based' && (
                        <button
                            onClick={handleCloseChat}
                            className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                        >
                            Close Chat
                        </button>
                    )}
                    <button
                        onClick={handleDeleteChat}
                        className="bg-white/20 hover:bg-red-500/40 p-2 rounded-lg transition-all text-white border border-white/20"
                        title="Delete Chat"
                    >
                        <Trash2 size={18} />
                    </button>
                    <button
                        onClick={onClose}
                        className="bg-white/20 hover:bg-white/30 p-2 rounded-lg transition-all"
                    >
                        <X size={20} />
                    </button>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
                {messages.map((msg) => {
                    const isOwn = msg.sender._id === user._id;
                    return (
                        <div key={msg._id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[70%] ${isOwn ? 'order-2' : 'order-1'}`}>
                                <div className={`px-4 py-2 rounded-2xl ${isOwn
                                    ? 'bg-brand-red text-white rounded-br-none'
                                    : 'bg-white text-gray-900 border border-gray-200 rounded-bl-none'
                                    }`}>
                                    {!isOwn && (
                                        <p className="text-xs font-black text-gray-500 mb-1">
                                            {msg.sender.name} ({msg.sender.role})
                                        </p>
                                    )}
                                    <p className="text-sm">
                                        {msg.content.split(/(@\w+)/g).map((part, i) =>
                                            part.startsWith('@')
                                                ? <span key={i} className={`font-black ${isOwn ? 'text-white underline' : 'text-brand-red'}`}>{part}</span>
                                                : part
                                        )}
                                    </p>
                                    <p className={`text-[10px] mt-1 ${isOwn ? 'text-white/70' : 'text-gray-400'}`}>
                                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </div>
                        </div>
                    );
                })}
                {isTyping && (
                    <div className="flex justify-start">
                        <div className="bg-white border border-gray-200 px-4 py-2 rounded-2xl rounded-bl-none">
                            <p className="text-xs text-gray-500 italic">{typingUser} is typing...</p>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            {chat.isActive ? (
                <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-gray-200 relative">
                    {showSuggestions && (
                        <div className="absolute bottom-full left-4 mb-2 w-64 bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden z-[100]">
                            <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Mention Staff</p>
                            </div>
                            <div className="max-h-48 overflow-y-auto">
                                {suggestions.map((suggestion, index) => (
                                    <button
                                        key={suggestion._id}
                                        type="button"
                                        onClick={() => selectMention(suggestion)}
                                        className={`w-full px-4 py-2.5 text-left flex items-center justify-between transition-colors ${index === suggestionIndex ? 'bg-red-50 text-brand-red' : 'hover:bg-gray-50'
                                            }`}
                                    >
                                        <div className="flex flex-col">
                                            <span className="text-sm font-bold">{suggestion.name}</span>
                                            <span className="text-[10px] opacity-60 uppercase">{suggestion.role}</span>
                                        </div>
                                        {index === suggestionIndex && <div className="w-1.5 h-1.5 bg-brand-red rounded-full" />}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={newMessage}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            placeholder="Type a message... (use @ to mention)"
                            className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:border-brand-red transition-all"
                        />
                        <button
                            type="submit"
                            disabled={!newMessage.trim()}
                            className="bg-brand-red text-white px-6 py-3 rounded-xl font-bold hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                        >
                            <Send size={18} />
                        </button>
                    </div>
                </form>
            ) : (
                <div className="p-4 bg-gray-100 border-t border-gray-200 text-center">
                    <p className="text-sm text-gray-500 font-medium">This chat has been closed</p>
                </div>
            )}
        </div>
    );
};

export default ChatWindow;
