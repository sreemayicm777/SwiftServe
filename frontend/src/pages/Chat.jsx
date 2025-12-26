import { useState, useEffect } from 'react';
import { MessageCircle, Plus, Users } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import ChatList from '../components/ChatList';
import ChatWindow from '../components/ChatWindow';

const Chat = () => {
    const { user } = useAuth();
    const { socket, showModal } = useNotification();
    const [chats, setChats] = useState([]);
    const [selectedChat, setSelectedChat] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchChats();

        // Listen for new chats
        if (socket) {
            socket.on('new_chat', handleNewChat);
            return () => socket.off('new_chat', handleNewChat);
        }
    }, [socket]);

    const handleNewChat = () => {
        fetchChats();
    };

    const fetchChats = async () => {
        try {
            const { data } = await api.get('/chats');
            setChats(data);
        } catch (error) {
            console.error('Error fetching chats:', error);
        }
        setLoading(false);
    };

    const handleCreateMenuInquiry = async () => {
        if (user.role !== 'user') {
            showModal({ title: 'Access Denied', message: 'Only registered customers can initiate menu inquiry chats.', type: 'warning' });
            return;
        }

        try {
            const { data } = await api.post('/chats/menu-inquiry');
            setChats(prev => [data, ...prev]);
            setSelectedChat(data);
        } catch (error) {
            showModal({ title: 'Chat Error', message: error.response?.data?.message || 'Failed to initiate inquiry chat.', type: 'danger' });
        }
    };

    const handleCreateStaffAdminChat = async () => {
        if (user.role !== 'staff' && user.role !== 'kitchen') {
            showModal({ title: 'Access Denied', message: 'Only staff members can initiate administrative chats.', type: 'warning' });
            return;
        }

        try {
            const { data } = await api.post('/chats/staff-admin');
            setChats(prev => [data, ...prev]);
            setSelectedChat(data);
        } catch (error) {
            showModal({ title: 'Chat Error', message: error.response?.data?.message || 'Failed to initiate admin chat.', type: 'danger' });
        }
    };

    const handleSelectChat = (chat) => {
        setSelectedChat(chat);
    };

    const handleDeleteChat = async (chatId) => {
        const idToDelete = chatId || selectedChat?._id;
        if (!idToDelete) return;

        else {
            showConfirm({
                title: 'Delete Chat',
                message: 'Are you sure you want to delete this conversation? This will permanently remove all messages for you.',
                type: 'danger',
                confirmLabel: 'Delete Permanently',
                onConfirm: async () => {
                    try {
                        await api.delete(`/chats/${idToDelete}`);
                        if (selectedChat?._id === idToDelete) {
                            setSelectedChat(null);
                        }
                        fetchChats();
                    } catch (error) {
                        showModal({ title: 'Error', message: error.response?.data?.message || 'Failed to delete chat.', type: 'danger' });
                    }
                }
            });
        }
    };

    const handleCloseChat = () => {
        setSelectedChat(null);
        fetchChats();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red"></div>
            </div>
        );
    }

    return (
        <div className="h-screen flex flex-col">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 p-4 flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-black text-gray-900">Chat</h1>
                    <p className="text-sm text-gray-500 mt-1">Real-time messaging</p>
                </div>
                <div className="flex gap-2">
                    {user.role === 'user' && (
                        <button
                            onClick={handleCreateMenuInquiry}
                            className="bg-green-500 text-white px-4 py-2 rounded-xl font-bold hover:bg-green-600 transition-all flex items-center gap-2 shadow-lg shadow-green-200"
                        >
                            <MessageCircle size={18} />
                            Ask Staff
                        </button>
                    )}
                    {(user.role === 'staff' || user.role === 'kitchen') && (
                        <button
                            onClick={handleCreateStaffAdminChat}
                            className="bg-purple-500 text-white px-4 py-2 rounded-xl font-bold hover:bg-purple-600 transition-all flex items-center gap-2 shadow-lg shadow-purple-200"
                        >
                            <Users size={18} />
                            Chat with Admin
                        </button>
                    )}
                </div>
            </div>

            {/* Chat Interface */}
            <div className="flex-1 flex overflow-hidden">
                <div className="w-80 border-r border-gray-200 flex flex-col">
                    <ChatList
                        chats={chats}
                        selectedChat={selectedChat}
                        onSelectChat={setSelectedChat}
                        onDeleteChat={handleDeleteChat}
                        currentUserId={user?._id}
                    />
                </div>
                <ChatWindow
                    chat={selectedChat}
                    onClose={() => {
                        setSelectedChat(null);
                        fetchChats();
                    }}
                    onDeleteChat={handleDeleteChat}
                />
            </div>
        </div>
    );
};

export default Chat;
