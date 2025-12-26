import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useContext, useState, useEffect } from 'react';
import AuthContext from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';
import {
    LayoutDashboard, ClipboardList, Coffee, Calendar, Users, Layers,
    LogOut, Bell, ChefHat, ShoppingBag, Clock, Utensils, MessageSquare,
    ChevronRight, ChevronDown
} from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import FloatingChat from './FloatingChat';

const Layout = () => {
    const { logout, user, updateUser, refreshUser } = useContext(AuthContext);
    const { notifications, markAllRead, socket, showModal, showConfirm, unreadChatCount } = useNotification();
    const navigate = useNavigate();
    const location = useLocation();
    const [isUsersMenuOpen, setIsUsersMenuOpen] = useState(false);
    const [isNotificationOpen, setIsNotificationOpen] = useState(false);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        if (!socket) return;

        setIsConnected(socket.connected);

        const onConnect = () => setIsConnected(true);
        const onDisconnect = () => setIsConnected(false);

        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
        };
    }, [socket]);

    const unreadCount = notifications ? notifications.filter(n => !n.read).length : 0;

    // Poll user profile to keep availability sync
    useEffect(() => {
        if (user) {
            const interval = setInterval(refreshUser, 10000);
            return () => clearInterval(interval);
        }
    }, [user?.token]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleNotificationClick = () => {
        setIsNotificationOpen(!isNotificationOpen);
        if (!isNotificationOpen) {
            markAllRead();
        }
    };

    const [isUpdating, setIsUpdating] = useState(false);

    const toggleAvailability = async () => {
        if (isUpdating) return;
        setIsUpdating(true);
        try {
            const { data } = await api.put('/users/availability');
            updateUser({ isAvailable: data.isAvailable });
        } catch (error) {
            console.error('Error updating availability:', error);
            const message = error.response?.data?.message || 'Error updating availability';
            showModal({ title: 'Status Error', message: message, type: 'danger' });
        } finally {
            setIsUpdating(false);
        }
    };

    const isActive = (path) => location.pathname === path;
    const [activeSession, setActiveSession] = useState(null);

    const fetchActiveSession = async () => {
        if (user?.role === 'user') {
            try {
                const { data } = await api.get('/bookings/my?limit=100'); // Get all to find active
                const current = data.bookings.find(b =>
                    b.status === 'Confirmed' &&
                    b.isActivated &&
                    ['Walk-in', 'Dinner', 'Lunch'].some(slot => String(b.timeSlot).includes(slot)) // Flexible match
                );
                setActiveSession(current || null);
            } catch (error) {
                console.error("Error checking active session:", error);
            }
        }
    };

    useEffect(() => {
        fetchActiveSession();
        // Poll for updates (e.g., if they book via another tab)
        const interval = setInterval(fetchActiveSession, 15000);
        return () => clearInterval(interval);
    }, [user, location.pathname]); // Re-check on nav change

    const handleFinishDining = async () => {
        if (!activeSession) return;

        // Check for active orders before allowing finish
        try {
            const { data } = await api.get('/orders/myorders');
            const activeOrders = (data.orders || []).filter(order =>
                ['Pending', 'Preparing', 'Ready'].includes(order.status)
            );

            if (activeOrders.length > 0) {
                showModal({
                    title: 'Active Orders Present',
                    message: 'You still have orders being prepared or waiting to be delivered. Please wait for them to be delivered before finishing your session.',
                    type: 'warning'
                });
                return;
            }
        } catch (error) {
            console.error('Error checking active orders:', error);
            // Optional: fail open or closed? Let's warn but allow if check fails to avoid lockouts, or block?
            // Safer to block and ask to retry.
            showModal({ title: 'System Error', message: 'Could not verify order status. Please try again.', type: 'danger' });
            return;
        }

        showConfirm({
            title: 'Finish Dining',
            message: 'Are you sure you want to finish your dining session? This will release your table.',
            type: 'warning',
            confirmLabel: 'Finish Now',
            onConfirm: async () => {
                try {
                    await api.put(`/bookings/${activeSession._id}/complete`);
                    setActiveSession(null);
                    localStorage.removeItem('selectedTable');
                    toast.success('Dining session completed. Thank you for visiting! 👋');
                    navigate('/');
                } catch (error) {
                    showModal({ title: 'Error', message: error.response?.data?.message || "Failed to complete session.", type: 'danger' });
                }
            }
        });
    };

    const addTestNotification = () => {
        toast.success("UI Notification Test Success!");
    };

    return (
        <div className="flex h-screen bg-gray-50 font-sans overflow-hidden">
            {/* Sidebar */}
            <div className="w-72 bg-white shadow-xl flex flex-col relative z-20">
                <div className="px-6 py-8">
                    <h1 className="text-2xl font-extrabold text-brand-red tracking-tight flex items-center gap-3">
                        <img src="/favicon.png" alt="SwiftServe Logo" className="w-10 h-10 object-contain mix-blend-multiply" />
                        <span>SwiftServe</span>
                    </h1>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-[3.25rem] mt-0.5">Restaurant Manager</p>
                </div>

                <nav className="flex-1 px-4 space-y-3 overflow-y-auto">
                    {user?.role === 'admin' && (
                        <>
                            <Link to="/dashboard" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/dashboard') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <LayoutDashboard size={22} />
                                <span className="font-semibold">Dashboard</span>
                            </Link>
                            <Link to="/orders" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/orders') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <ClipboardList size={22} />
                                <span className="font-semibold">Orders</span>
                            </Link>
                            <Link to="/menu" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/menu') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <Coffee size={22} />
                                <span className="font-semibold">Menu</span>
                            </Link>
                            <Link to="/admin/bookings" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/admin/bookings') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <Calendar size={22} />
                                <span className="font-semibold">Reservations</span>
                            </Link>
                        </>
                    )}

                    {user?.role === 'kitchen' && (
                        <>
                            <Link to="/kitchen" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/kitchen') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <ChefHat size={22} />
                                <span className="font-semibold">Kitchen Dashboard</span>
                            </Link>
                            <Link to="/orders" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/orders') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <ClipboardList size={22} />
                                <span className="font-semibold">Active Orders</span>
                            </Link>
                            <Link to="/menu" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/menu') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <Coffee size={22} />
                                <span className="font-semibold">Menu Inventory</span>
                            </Link>
                        </>
                    )}

                    {user?.role === 'staff' && (
                        <>
                            <Link to="/deliveries" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/deliveries') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <ShoppingBag size={22} />
                                <span className="font-semibold">Current Deliveries</span>
                            </Link>
                            <Link to="/delivery-history" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/delivery-history') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <Clock size={22} />
                                <span className="font-semibold">History</span>
                            </Link>
                        </>
                    )}

                    {user?.role === 'user' && (
                        <>
                            <Link to="/tables" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/tables') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <Layers size={22} />
                                <span className="font-semibold">Book a Table</span>
                            </Link>
                            <Link to="/my-orders" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/my-orders') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <ShoppingBag size={22} />
                                <span className="font-semibold">My Orders</span>
                            </Link>
                            <Link to="/book" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/book') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <Utensils size={22} />
                                <span className="font-semibold">Advance Booking</span>
                            </Link>
                            <Link to="/my-bookings" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/my-bookings') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <Calendar size={22} />
                                <span className="font-semibold">My Reservations</span>
                            </Link>
                        </>
                    )}


                    {user?.role === 'admin' && (
                        <>
                            <div className="pt-4 pb-2">
                                <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Administration</p>
                            </div>
                            <div>
                                <button
                                    onClick={() => setIsUsersMenuOpen(!isUsersMenuOpen)}
                                    className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all duration-200 ${isActive('/admin/users') || isUsersMenuOpen ? 'text-gray-900 bg-gray-50' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
                                >
                                    <div className="flex items-center space-x-4">
                                        <Users size={22} />
                                        <span className="font-semibold">Manage Users</span>
                                    </div>
                                    {isUsersMenuOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                </button>
                                {isUsersMenuOpen && (
                                    <div className="ml-12 mt-1 space-y-1">
                                        <Link to="/admin/users" className={`block py-2 px-4 rounded-xl text-sm ${location.pathname === '/admin/users' && !location.search ? 'text-brand-red font-bold bg-red-50' : 'text-gray-500 hover:text-gray-900'}`}>
                                            All Users
                                        </Link>
                                        <Link to="/admin/users?role=admin" className={`block py-2 px-4 rounded-xl text-sm ${location.search.includes('role=admin') ? 'text-brand-red font-bold bg-red-50' : 'text-gray-500 hover:text-gray-900'}`}>
                                            Admins
                                        </Link>
                                        <Link to="/admin/users?role=staff" className={`block py-2 px-4 rounded-xl text-sm ${location.search.includes('role=staff') ? 'text-brand-red font-bold bg-red-50' : 'text-gray-500 hover:text-gray-900'}`}>
                                            Staff
                                        </Link>
                                        <Link to="/admin/users?role=kitchen" className={`block py-2 px-4 rounded-xl text-sm ${location.search.includes('role=kitchen') ? 'text-brand-red font-bold bg-red-50' : 'text-gray-500 hover:text-gray-900'}`}>
                                            Kitchen
                                        </Link>
                                    </div>
                                )}
                            </div>
                            <Link to="/admin/floors" className={`flex items-center space-x-4 p-4 rounded-2xl transition-all duration-200 ${isActive('/admin/floors') ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                                <Layers size={22} />
                                <span className="font-semibold">Floors & Layout</span>
                            </Link>
                        </>
                    )}
                </nav>

                <div className="p-6 border-t border-gray-100">
                    <div
                        onClick={addTestNotification}
                        className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors"
                        title="Click to test notifications"
                    >
                        <div className="w-10 h-10 bg-brand-orange rounded-full flex items-center justify-center text-white font-bold shrink-0">
                            {user?.name?.charAt(0) || 'U'}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-bold text-gray-800 truncate">{user?.name}</p>
                            <p className="text-xs text-gray-500 truncate">{user?.role}</p>
                        </div>
                    </div>

                    {user?.role === 'staff' && (
                        <div className="px-2 mb-4">
                            <button
                                onClick={toggleAvailability}
                                disabled={isUpdating}
                                className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 transition-all duration-300 transform active:scale-95 ${(user?.isAvailable ?? true)
                                    ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-200 hover:bg-emerald-600'
                                    : 'bg-gray-100 text-gray-400 border border-gray-200 hover:bg-gray-200'
                                    } ${isUpdating ? 'opacity-50 cursor-wait' : ''}`}
                            >
                                <div className={`w-2 h-2 rounded-full ${(user?.isAvailable ?? true) ? 'bg-white animate-pulse' : 'bg-gray-400'}`}></div>
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-inherit">
                                    {(user?.isAvailable ?? true) ? 'Available' : 'Busy'}
                                </span>
                            </button>
                        </div>
                    )}

                    <button onClick={handleLogout} className="flex items-center justify-center space-x-2 p-3 w-full rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors">
                        <LogOut size={18} />
                        <span className="font-medium">Logout</span>
                    </button>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Header */}
                <header className="h-20 min-h-[5rem] bg-white border-b border-gray-100 flex items-center justify-between px-8 shrink-0 z-10">
                    <div className="text-xl font-black text-gray-800 uppercase tracking-tight">
                        {location.pathname === '/' ? 'Dashboard' :
                            location.pathname.split('/').filter(Boolean).pop()?.replace(/-/g, ' ') || 'Dashboard'}
                    </div>

                    <div className="relative">
                        <button
                            onClick={handleNotificationClick}
                            className={`p-3 rounded-2xl transition-all relative group ${isNotificationOpen ? 'bg-brand-red text-white shadow-lg shadow-brand-red/30' : 'bg-gray-50 text-gray-500 hover:text-brand-red hover:bg-red-50'}`}
                        >
                            <Bell size={22} className={unreadCount > 0 ? 'animate-bounce' : ''} />

                            {/* Connection Status Dot */}
                            <span className={`absolute top-0 right-0 w-3 h-3 rounded-full border-2 border-white ${isConnected ? 'bg-emerald-500' : 'bg-brand-red animate-pulse'}`} title={isConnected ? "Connected" : "Disconnected"}></span>

                            {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 w-5 h-5 bg-brand-red text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white ring-4 ring-red-50">
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        {isNotificationOpen && (
                            <div className="absolute right-0 mt-4 w-96 bg-white rounded-[2.5rem] shadow-2xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-4 duration-300">
                                <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                                    <h3 className="font-black text-gray-800 uppercase tracking-widest text-[10px]">Recent Alerts</h3>
                                    <span className="text-[10px] bg-brand-red text-white px-2.5 py-1 rounded-full font-black">
                                        {notifications.length}
                                    </span>
                                </div>
                                <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                                    {notifications.length === 0 ? (
                                        <div className="p-12 text-center">
                                            <div className="w-16 h-16 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
                                                <Bell size={24} className="text-gray-200" />
                                            </div>
                                            <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Inbox is Empty</p>
                                        </div>
                                    ) : (
                                        notifications.map((notif) => (
                                            <div
                                                key={notif.id}
                                                className={`p-6 flex gap-4 transition-colors hover:bg-gray-50 border-b border-gray-50 last:border-0 ${!notif.read ? 'bg-red-50/30' : ''}`}
                                            >
                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${notif.type === 'kitchen' ? 'bg-orange-500 text-white' :
                                                    notif.type === 'delivery' ? 'bg-emerald-500 text-white' :
                                                        'bg-brand-red text-white'
                                                    }`}>
                                                    {notif.type === 'kitchen' ? <ChefHat size={20} /> :
                                                        notif.type === 'delivery' ? <ShoppingBag size={20} /> :
                                                            <Calendar size={20} />}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-start mb-1">
                                                        <p className="text-sm font-black text-gray-900 leading-none">{notif.title}</p>
                                                        <p className="text-[10px] text-gray-400 font-bold whitespace-nowrap ml-2">
                                                            {new Date(notif.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </p>
                                                    </div>
                                                    <p className="text-xs text-gray-500 font-medium leading-relaxed">{notif.message}</p>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                                {notifications.length > 0 && (
                                    <div className="p-5 bg-gray-50 border-t border-gray-100 text-center">
                                        <button
                                            onClick={() => setIsNotificationOpen(false)}
                                            className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 hover:text-brand-red transition-all"
                                        >
                                            Dismiss Panel
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </header>

                <main className="flex-1 overflow-auto bg-gray-50/50 relative">
                    <div className="p-8 max-w-7xl mx-auto min-h-full">
                        <Outlet />
                    </div>
                </main>
            </div>

            {/* Active Dining Session Floating Bar */}
            {activeSession && (
                <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white rounded-2xl shadow-2xl p-4 z-50 flex items-center gap-6 border-2 border-brand-red animate-slide-in-up">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center text-brand-red">
                            <Utensils size={24} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Current Session</p>
                            <h3 className="text-lg font-black text-gray-900 leading-none">
                                {activeSession.table ? `Table ${activeSession.table.tableNo}` : 'Dining In'}
                            </h3>
                        </div>
                    </div>
                    <div className="h-8 w-px bg-gray-100"></div>
                    <button
                        onClick={handleFinishDining}
                        className="bg-gray-900 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
                    >
                        <LogOut size={16} />
                        Finish Dining
                    </button>
                </div>
            )}

            {/* Floating Chat */}
            <FloatingChat />
        </div>
    );
};

export default Layout;
