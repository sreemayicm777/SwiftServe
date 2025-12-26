import { MessageCircle, Trash2 } from 'lucide-react';

const ChatList = ({ chats, selectedChat, onSelectChat, onDeleteChat, currentUserId }) => {
    const getUnreadCount = (chat, userId) => {
        return chat.unreadCount?.[userId] || chat.unreadCount?.get?.(userId) || 0;
    };

    const getChatTitle = (chat, userId) => {
        const otherParticipants = chat.participants.filter(p => {
            const pId = typeof p === 'object' ? p._id?.toString() : p.toString();
            return pId !== userId?.toString();
        });
        const otherParticipant = otherParticipants[0];

        if (chat.chatType === 'order_based') {
            return `Order Chat - ${otherParticipant?.name || 'Kitchen'}`;
        } else if (chat.chatType === 'menu_inquiry') {
            return `Menu Inquiry - ${otherParticipant?.name || 'Staff'}`;
        } else if (chat.chatType === 'staff_admin') {
            // Check if it's a team chat (more than 2 participants)
            if (chat.participants.length > 2) {
                const hasKitchen = chat.participants.some(p => p.role === 'kitchen');
                return hasKitchen ? 'Kitchen Team' : 'Staff Team';
            }
            return `${otherParticipant?.name || 'Admin'} (${otherParticipant?.role || 'staff'})`;
        }
        return otherParticipant?.name || 'Chat';
    };

    return (
        <div className="flex-1 bg-white flex flex-col min-w-0">
            <div className="flex-1 overflow-y-auto">
                {chats.length === 0 ? (
                    <div className="p-8 text-center text-gray-400">
                        <MessageCircle size={48} className="mx-auto mb-3 opacity-20" />
                        <p className="font-medium">No chats yet</p>
                        <p className="text-xs mt-1">Start a conversation!</p>
                    </div>
                ) : (
                    chats.map(chat => {
                        const unreadCount = getUnreadCount(chat, currentUserId);
                        const isSelected = selectedChat?._id === chat._id;

                        return (
                            <div
                                key={chat._id}
                                onClick={() => onSelectChat(chat)}
                                className={`p-4 border-b border-gray-100 cursor-pointer transition-all group relative ${isSelected
                                    ? 'bg-brand-red/10 border-l-4 border-l-brand-red'
                                    : 'hover:bg-gray-50'
                                    } ${!chat.isActive ? 'opacity-60' : ''}`}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <h3 className="font-bold text-sm text-gray-900 line-clamp-1 pr-8">
                                        {getChatTitle(chat, currentUserId)}
                                    </h3>
                                    <div className="flex items-center gap-2">
                                        {unreadCount > 0 && (
                                            <span className="bg-brand-red text-white text-[10px] font-black px-2 py-0.5 rounded-full min-w-[20px] text-center">
                                                {unreadCount}
                                            </span>
                                        )}
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onDeleteChat(chat._id);
                                            }}
                                            className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-100 text-gray-400 hover:text-brand-red rounded-lg transition-all"
                                            title="Delete Chat"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                                <p className="text-xs text-gray-500 line-clamp-1">
                                    {chat.lastMessage || 'No messages yet'}
                                </p>
                                <div className="flex justify-between items-center mt-2">
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${chat.chatType === 'order_based'
                                        ? 'bg-blue-100 text-blue-700'
                                        : chat.chatType === 'menu_inquiry'
                                            ? 'bg-green-100 text-green-700'
                                            : (chat.chatType === 'staff_admin' && (
                                                chat.participants.some(p => p.role === 'kitchen') ||
                                                chat.participants.some(p => typeof p === 'string' && p.includes('kitchen')) // fallback
                                            ))
                                                ? 'bg-orange-100 text-orange-700'
                                                : 'bg-purple-100 text-purple-700'
                                        }`}>
                                        {chat.chatType === 'order_based' ? 'Order' :
                                            chat.chatType === 'menu_inquiry' ? 'Menu' :
                                                (chat.chatType === 'staff_admin' && chat.participants.some(p => p.role === 'kitchen'))
                                                    ? 'Kitchen' : 'Staff'}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        {!chat.isActive && (
                                            <span className="text-[10px] text-gray-400 font-medium">Closed</span>
                                        )}
                                        {chat.lastMessageAt && (
                                            <span className="text-[10px] text-gray-400">
                                                {new Date(chat.lastMessageAt).toLocaleDateString()}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default ChatList;
