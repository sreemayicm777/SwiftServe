import { useState, useEffect } from 'react';
import { MessageCircle, X, Plus, Users, ChefHat } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import ChatList from './ChatList';
import ChatWindow from './ChatWindow';

const FloatingChat = () => {
    const { user } = useAuth();
    const { socket, showModal, showConfirm } = useNotification();
    const [isOpen, setIsOpen] = useState(false);
    const [chats, setChats] = useState([]);
    const [selectedChat, setSelectedChat] = useState(null);
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (isOpen) {
            fetchChats();
        }

        // Listen for new chats and messages
        if (socket) {
            socket.on('new_chat', handleNewChat);
            socket.on('message_received', handleNewMessage);
            return () => {
                socket.off('new_chat', handleNewChat);
                socket.off('message_received', handleNewMessage);
            };
        }
    }, [socket, isOpen]);

    useEffect(() => {
        // Calculate total unread count
        const total = chats.reduce((sum, chat) => {
            const count = chat.unreadCount?.[user?._id] || 0;
            return sum + count;
        }, 0);
        setUnreadCount(total);
    }, [chats, user]);

    const handleNewChat = () => {
        fetchChats();
    };

    const handleNewMessage = (data) => {
        fetchChats();
    };

    const fetchChats = async () => {
        try {
            const { data } = await api.get('/chats');
            setChats(data);
        } catch (error) {
            console.error('Error fetching chats:', error);
        }
    };

    const handleCreateMenuInquiry = async () => {
        if (user.role !== 'user') {
            showModal({ title: 'Access Denied', message: 'Only registered customers can create menu inquiry chats.', type: 'warning' });
            return;
        }

        try {
            const { data } = await api.post('/chats/menu-inquiry');
            setChats(prev => [data, ...prev]);
            setSelectedChat(data);
        } catch (error) {
            showModal({ title: 'Chat Error', message: error.response?.data?.message || 'Failed to initiate menu inquiry chat. Please try again.', type: 'danger' });
        }
    };

    const handleCreateStaffAdminChat = async () => {
        if (user.role !== 'staff' && user.role !== 'kitchen') {
            showModal({ title: 'Access Denied', message: 'Only staff and kitchen members can initiate administrative chats.', type: 'warning' });
            return;
        }

        try {
            const { data } = await api.post('/chats/staff-admin');
            setChats(prev => [data, ...prev]);
            setSelectedChat(data);
        } catch (error) {
            showModal({ title: 'Chat Error', message: error.response?.data?.message || 'Failed to initiate admin chat. Please try again.', type: 'danger' });
        }
    };

    const handleCreateAdminInternalChat = async (targetRole) => {
        if (user.role !== 'admin') {
            showModal({ title: 'Access Denied', message: 'Only administrators can initiate internal broadcasts.', type: 'danger' });
            return;
        }

        try {
            const { data } = await api.post('/chats/admin-internal', { targetRole });
            setChats(prev => {
                const exists = prev.find(c => c._id === data._id);
                if (exists) return prev;
                return [data, ...prev];
            });
            setSelectedChat(data);
        } catch (error) {
            showModal({ title: 'Broadcast Failed', message: error.response?.data?.message || 'Failed to initiate internal communication.', type: 'danger' });
        }
    };

    const handleSelectChat = (chat) => {
        setSelectedChat(chat);
    };

    const handleCloseChat = () => {
        setSelectedChat(null);
        fetchChats();
    };

    const handleDeleteChat = async (chatId) => {
        showConfirm({
            title: 'Delete Chat',
            message: 'Are you sure you want to delete this chat permanently? This action cannot be undone and all message history will be lost.',
            type: 'danger',
            confirmLabel: 'Delete Permanently',
            onConfirm: async () => {
                try {
                    await api.delete(`/chats/${chatId}`);
                    if (selectedChat?._id === chatId) {
                        setSelectedChat(null);
                    }
                    fetchChats();
                } catch (error) {
                    showModal({ title: 'Delete Failed', message: error.response?.data?.message || 'Failed to delete chat.', type: 'danger' });
                }
            }
        });
    };

    const toggleChat = () => {
        setIsOpen(!isOpen);
        if (!isOpen) {
            setSelectedChat(null);
        }
    };

    return (
        <>
            {/* Floating Chat Button */}
            <button
                onClick={toggleChat}
                className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-brand-red to-red-600 text-white rounded-full shadow-2xl hover:shadow-red-300 hover:scale-110 transition-all duration-300 flex items-center justify-center z-50 group"
            >
                {isOpen ? (
                    <X size={28} className="group-hover:rotate-90 transition-transform duration-300" />
                ) : (
                    <MessageCircle size={28} className="group-hover:scale-110 transition-transform" />
                )}
                {!isOpen && unreadCount > 0 && (
                    <span className="absolute -top-2 -right-2 w-7 h-7 bg-yellow-400 text-gray-900 text-xs font-black rounded-full flex items-center justify-center border-4 border-white shadow-lg animate-bounce">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Chat Interface Overlay */}
            {isOpen && (
                <div className="fixed bottom-24 right-6 w-[400px] h-[550px] bg-white rounded-3xl shadow-2xl border border-gray-200 z-50 flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-300">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-brand-red to-red-600 text-white p-4 flex justify-between items-center shadow-md">
                        <div className="flex items-center gap-3">
                            {selectedChat && (
                                <button
                                    onClick={() => setSelectedChat(null)}
                                    className="p-1 hover:bg-white/20 rounded-lg transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            )}
                            <MessageCircle size={22} />
                            <div>
                                <h2 className="text-base font-black leading-tight">
                                    {selectedChat ? 'Conversation' : 'Messages'}
                                </h2>
                                {!selectedChat && (
                                    <p className="text-[10px] opacity-90">{chats.length} conversation{chats.length !== 1 ? 's' : ''}</p>
                                )}
                            </div>
                        </div>
                        <div className="flex gap-2">
                            {!selectedChat && user?.role === 'user' && (
                                <button
                                    onClick={handleCreateMenuInquiry}
                                    className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                                    title="Ask Staff about Menu"
                                >
                                    <Plus size={14} />
                                    Ask Staff
                                </button>
                            )}
                            {!selectedChat && (user?.role === 'staff' || user?.role === 'kitchen') && (
                                <button
                                    onClick={handleCreateStaffAdminChat}
                                    className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                                    title="Chat with Admin"
                                >
                                    <Users size={14} />
                                    Admin
                                </button>
                            )}
                            {!selectedChat && user?.role === 'admin' && (
                                <>
                                    <button
                                        onClick={() => handleCreateAdminInternalChat('staff')}
                                        className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                                        title="Contact Staff"
                                    >
                                        <Users size={14} />
                                        Staff
                                    </button>
                                    <button
                                        onClick={() => handleCreateAdminInternalChat('kitchen')}
                                        className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                                        title="Contact Kitchen"
                                    >
                                        <ChefHat size={14} />
                                        Kitchen
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Chat Content */}
                    <div className="flex-1 flex overflow-hidden relative">
                        {!selectedChat ? (
                            <ChatList
                                chats={chats}
                                selectedChat={selectedChat}
                                onSelectChat={handleSelectChat}
                                onDeleteChat={handleDeleteChat}
                                currentUserId={user?._id}
                            />
                        ) : (
                            <ChatWindow
                                chat={selectedChat}
                                onClose={handleCloseChat}
                                onDeleteChat={() => handleDeleteChat(selectedChat._id)}
                            />
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default FloatingChat;
