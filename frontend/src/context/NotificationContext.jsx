import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast, { Toaster } from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from './AuthContext';
import { AlertCircle, CheckCircle2, Info, Trash2, X } from 'lucide-react';

const NotificationContext = createContext();

export const useNotification = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
    const { user } = useAuth();
    const [socket, setSocket] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const [unreadChatCount, setUnreadChatCount] = useState(0);
    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        title: '',
        message: '',
        type: 'info', // 'info', 'success', 'danger', 'warning'
        confirmLabel: 'Confirm',
        cancelLabel: 'Cancel',
        onConfirm: null,
        onCancel: null,
        isConfirm: false
    });

    const showModal = (config) => {
        setModalConfig({
            isOpen: true,
            title: config.title || 'Notification',
            message: config.message || '',
            type: config.type || 'info',
            confirmLabel: config.confirmLabel || 'OK',
            onConfirm: config.onConfirm || (() => setModalConfig(prev => ({ ...prev, isOpen: false }))),
            isConfirm: false
        });
    };

    const showConfirm = (config) => {
        setModalConfig({
            isOpen: true,
            title: config.title || 'Are you sure?',
            message: config.message || '',
            type: config.type || 'warning',
            confirmLabel: config.confirmLabel || 'Confirm',
            cancelLabel: config.cancelLabel || 'Cancel',
            onConfirm: () => {
                if (config.onConfirm) config.onConfirm();
                setModalConfig(prev => ({ ...prev, isOpen: false }));
            },
            onCancel: () => {
                if (config.onCancel) config.onCancel();
                setModalConfig(prev => ({ ...prev, isOpen: false }));
            },
            isConfirm: true
        });
    };

    const addNotification = (notif) => {
        setNotifications(prev => [{
            id: Date.now(),
            at: new Date(),
            read: false,
            ...notif
        }, ...prev].slice(0, 50)); // Keep last 50
    };

    const markAllRead = () => {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    };

    const fetchUnreadCount = async () => {
        if (!user) return;
        try {
            const { data } = await api.get('/chats/unread-count');
            setUnreadChatCount(data.totalUnread);
        } catch (error) {
            console.error('Error fetching unread chat count:', error);
        }
    };

    const refreshUnreadCount = () => {
        fetchUnreadCount();
    };

    useEffect(() => {
        if (user) {
            fetchUnreadCount();
        }
    }, [user]);

    useEffect(() => {
        if (user) {
            console.log(`[Socket] Connecting for user: ${user.name} (${user.role})`);
            const newSocket = io('http://127.0.0.1:5000', {
                transports: ['websocket', 'polling'], // Try websocket first
                reconnectionAttempts: 5
            });
            setSocket(newSocket);

            newSocket.on('connect', () => {
                console.log("[Socket] Connected! ID:", newSocket.id);
                newSocket.emit('join', user._id);
                newSocket.emit('joinRole', user.role);
                // toast.success("Live Updates Connected", { id: 'socket-conn' });
            });

            newSocket.on('connect_error', (err) => {
                console.error("[Socket] Connection Error:", err.message);
                // toast.error("Could not connect to live updates server", { id: 'socket-err' });
            });

            newSocket.on('disconnect', (reason) => {
                console.log("[Socket] Disconnected:", reason);
            });

            // Universal booking status updates (for the user who booked)
            newSocket.on('booking_status_update', (data) => {
                // Determine if this is for the current user (if userId provided)
                if (data.userId && data.userId !== user._id) return;

                const msg = `Booking Status: ${data.status}`;
                toast.success(msg, {
                    duration: 5000,
                    icon: '📅'
                });
                addNotification({ title: 'Booking Update', message: msg, type: 'booking' });
            });

            // Universal order status updates (for the user who ordered)
            newSocket.on('order_status_update', (data) => {
                // Determine if this is for the current user (if userId provided)
                if (data.userId && data.userId !== user._id) return;

                let msg = `Order Status: ${data.status}`;
                if (data.status === 'Ready' && data.staffName) {
                    msg = `Order is Ready! ${data.staffName} will deliver it to you.`;
                } else if (data.status === 'Completed') {
                    msg = `Order Delivered! Enjoy your meal.`;
                }

                toast(msg, {
                    duration: 6000,
                    icon: data.status === 'Ready' ? '🚴' : '🍕'
                });
                addNotification({ title: 'Order Update', message: msg, type: 'order' });
            });

            // Role specific notifications
            if (user.role === 'admin') {
                // New booking request
                newSocket.on('new_reservation', (data) => {
                    const timeStr = new Date(data.date).toLocaleDateString();
                    let msg = `New Booking: ${data.guest} (${data.guests} guests) on ${timeStr} at ${data.timeSlot}`;
                    if (data.isCustomTable) {
                        msg += ' - Custom table required!';
                    }
                    toast.success(msg, {
                        duration: 10000,
                        position: 'top-right',
                        icon: '📅'
                    });
                    addNotification({
                        title: 'New Reservation Request',
                        message: msg,
                        type: 'reservation'
                    });
                });

                // Booking confirmed
                newSocket.on('booking_confirmed', (data) => {
                    const timeStr = new Date(data.date).toLocaleDateString();
                    const msg = `Confirmed: ${data.guest} (${data.guests} guests) on ${timeStr} at ${data.timeSlot}`;
                    toast.success(msg, {
                        duration: 6000,
                        position: 'top-right',
                        icon: '✅'
                    });
                    addNotification({
                        title: 'Booking Confirmed',
                        message: msg,
                        type: 'booking_status'
                    });
                });

                // Booking rejected
                newSocket.on('booking_rejected', (data) => {
                    const timeStr = new Date(data.date).toLocaleDateString();
                    const msg = `Rejected: ${data.guest}'s booking for ${timeStr}`;
                    toast(msg, {
                        duration: 5000,
                        position: 'top-right',
                        icon: '❌'
                    });
                    addNotification({
                        title: 'Booking Rejected',
                        message: msg,
                        type: 'booking_status'
                    });
                });

                // Booking cancelled
                newSocket.on('booking_cancelled', (data) => {
                    const timeStr = new Date(data.date).toLocaleDateString();
                    const msg = `Cancelled: ${data.guest}'s booking for ${timeStr}`;
                    toast(msg, {
                        duration: 5000,
                        position: 'top-right',
                        icon: '🚫',
                        style: {
                            background: '#f59e0b',
                            color: '#fff'
                        }
                    });
                    addNotification({
                        title: 'Booking Cancelled',
                        message: msg,
                        type: 'booking_status'
                    });
                });

                // Customer checked in
                newSocket.on('booking_activated', (data) => {
                    const msg = `Check-in: ${data.guest} (${data.guests} guests) at Table ${data.tableNo}`;
                    toast.success(msg, {
                        duration: 7000,
                        position: 'top-right',
                        icon: '🎉',
                        style: {
                            background: '#10b981',
                            color: '#fff',
                            fontWeight: 'bold'
                        }
                    });
                    addNotification({
                        title: 'Guest Checked In',
                        message: msg,
                        type: 'check_in'
                    });
                });

                // Dining completed
                newSocket.on('booking_completed', (data) => {
                    const msg = `Completed: ${data.guest} finished dining at Table ${data.tableNo}`;
                    toast(msg, {
                        duration: 5000,
                        position: 'top-right',
                        icon: '🍽️',
                        style: {
                            background: '#6366f1',
                            color: '#fff'
                        }
                    });
                    addNotification({
                        title: 'Dining Completed',
                        message: msg,
                        type: 'completion'
                    });
                });
            }

            if (user.role === 'kitchen') {
                newSocket.on('new_order', (data) => {
                    const msg = 'NEW ORDER RECEIVED!';
                    toast.success(msg, {
                        duration: 10000,
                        position: 'top-center',
                        style: {
                            background: '#ff4b2b',
                            color: '#fff',
                            fontWeight: 'bold'
                        }
                    });
                    addNotification({ title: 'Kitchen Alert', message: msg, type: 'kitchen' });
                });

                newSocket.on('order_cancelled', (data) => {
                    const msg = data && data.id ? `ORDER #${data.id.slice(-6).toUpperCase()} CANCELLED!` : 'ORDER CANCELLED!';
                    toast.error(msg, {
                        duration: 10000,
                        position: 'top-center',
                        style: {
                            background: '#ef4444',
                            color: '#fff',
                            fontWeight: 'bold'
                        }
                    });
                    addNotification({ title: 'Order Cancelled', message: msg, type: 'kitchen' });
                });

                newSocket.on('order_updated', (data) => {
                    if (data.status === 'Completed') {
                        const msg = `Order #${data.id.slice(-6).toUpperCase()} Delivered by ${data.assignedStaff || 'Staff'}`;
                        toast.success(msg, {
                            duration: 5000,
                            style: {
                                background: '#10b981',
                                color: '#fff',
                                fontWeight: 'bold'
                            }
                        });
                        addNotification({ title: 'Order Delivered', message: msg, type: 'kitchen' });
                    } else if (data.assignedStaff) {
                        const msg = `Staff ${data.assignedStaff} assigned to Order #${data.id.slice(-6).toUpperCase()}`;
                        toast(msg, { icon: '👨‍🍳' });
                        addNotification({ title: 'Staff Update', message: msg, type: 'kitchen' });
                    }
                });
            }

            if (user.role === 'staff') {
                newSocket.on('order_ready', (data) => {
                    let msg = 'ORDER READY FOR SERVING!';
                    if (data.staffName === user.name) {
                        msg = 'YOU HAVE A NEW ORDER READY TO SERVE!';
                    }
                    toast(msg, {
                        duration: 8000,
                        icon: '🔔',
                        style: {
                            background: '#4CAF50',
                            color: '#fff'
                        }
                    });
                    addNotification({ title: 'Delivery Alert', message: msg, type: 'delivery' });
                });

                newSocket.on('order_assigned', (data) => {
                    toast.success(data.message, {
                        duration: 5000,
                        icon: '📋'
                    });
                    addNotification({ title: 'New Assignment', message: data.message, type: 'delivery' });
                });
            }

            // Chat notifications (for all users)
            newSocket.on('new_chat', (data) => {
                const msg = data.type === 'order_based'
                    ? 'New order chat created'
                    : data.type === 'menu_inquiry'
                        ? `${data.from} has a menu question`
                        : `${data.from} (${data.role}) wants to chat`;

                toast(msg, {
                    duration: 6000,
                    icon: '💬',
                    style: {
                        background: '#3b82f6',
                        color: '#fff'
                    }
                });
                addNotification({ title: 'New Chat', message: msg, type: 'chat' });
            });

            newSocket.on('message_received', (data) => {
                // Only show notification if not currently in that chat
                const msg = `${data.from}: New message`;
                toast(msg, {
                    duration: 4000,
                    icon: '💬'
                });
                addNotification({ title: 'New Message', message: msg, type: 'message' });
                refreshUnreadCount();
            });

            newSocket.on('chat_closed', (data) => {
                const msg = data.reason || `Chat closed by ${data.closedBy}`;
                toast(msg, {
                    duration: 5000,
                    icon: '🔒',
                    style: {
                        background: '#6b7280',
                        color: '#fff'
                    }
                });
                refreshUnreadCount();
            });

            return () => newSocket.close();
        }
    }, [user]);

    return (
        <NotificationContext.Provider value={{
            socket,
            notifications,
            unreadChatCount,
            refreshUnreadCount,
            markAllRead,
            showModal,
            showConfirm
        }}>
            {children}
            <Toaster position="bottom-right" reverseOrder={false} />

            {/* Global Premium Modal */}
            {modalConfig.isOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                    <div className="bg-white rounded-[32px] w-full max-w-sm shadow-2xl overflow-hidden animate-scale-in text-center p-8 relative">
                        <button
                            onClick={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
                            className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"
                        >
                            <X size={20} />
                        </button>

                        <div className={`w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center ${modalConfig.type === 'danger' ? 'bg-red-50 text-red-500' :
                            modalConfig.type === 'success' ? 'bg-emerald-50 text-emerald-500' :
                                modalConfig.type === 'warning' ? 'bg-amber-50 text-amber-500' :
                                    'bg-blue-50 text-blue-500'
                            }`}>
                            {modalConfig.type === 'danger' ? <Trash2 size={40} /> :
                                modalConfig.type === 'success' ? <CheckCircle2 size={40} /> :
                                    modalConfig.type === 'warning' ? <AlertCircle size={40} /> :
                                        <Info size={40} />}
                        </div>

                        <h2 className="text-2xl font-black text-gray-900 mb-2">{modalConfig.title}</h2>
                        <p className="text-gray-500 mb-8 leading-relaxed">
                            {modalConfig.message}
                        </p>

                        <div className="flex gap-3">
                            {modalConfig.isConfirm && (
                                <button
                                    onClick={modalConfig.onCancel}
                                    className="flex-1 py-4 rounded-2xl font-bold bg-gray-50 text-gray-500 hover:bg-gray-100 transition-all active:scale-95"
                                >
                                    {modalConfig.cancelLabel}
                                </button>
                            )}
                            <button
                                onClick={modalConfig.onConfirm}
                                className={`flex-[2] py-4 rounded-2xl font-black uppercase tracking-widest text-white transition-all active:scale-95 shadow-lg ${modalConfig.type === 'danger' ? 'bg-red-500 hover:bg-red-600 shadow-red-200' :
                                    modalConfig.type === 'success' ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200' :
                                        modalConfig.type === 'warning' ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-200' :
                                            'bg-blue-600 hover:bg-blue-700 shadow-blue-200'
                                    }`}
                            >
                                {modalConfig.confirmLabel}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </NotificationContext.Provider>
    );
};
