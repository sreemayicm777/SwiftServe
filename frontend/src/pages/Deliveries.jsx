import { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import AuthContext from '../context/AuthContext';
import { ShoppingBag, Clock, CheckCircle, PackageCheck, User, ChefHat, MapPin } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import toast from 'react-hot-toast';

const Deliveries = () => {
    const { user, updateUser } = useContext(AuthContext);
    const { socket, showConfirm } = useNotification();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (socket) {
            socket.on('order_ready', () => {
                fetchData();
            });
            return () => socket.off('order_ready');
        }
    }, [socket]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const { data } = await api.get('/orders?limit=1000');
            // Extract orders from paginated response
            const allOrders = data.orders || [];

            // Filter: Status is 'Ready' and assignedStaff matches current user
            const myDeliveries = allOrders.filter(order =>
                order.status === 'Ready' &&
                order.assignedStaff &&
                order.assignedStaff._id === user?._id
            );
            setOrders(myDeliveries);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching deliveries:', error);
            setLoading(false);
        }
    };

    const confirmDelivery = async (orderId) => {
        const order = orders.find(o => o._id === orderId);
        showConfirm({
            title: order?.paymentType === 'Cash' ? 'Confirm Payment' : 'Confirm Delivery',
            message: order?.paymentType === 'Cash'
                ? 'Has the customer paid in cash? This will finalize the order.'
                : 'Are you sure you have delivered this order to the customer?',
            type: 'success',
            confirmLabel: 'Confirm Now',
            onConfirm: async () => {
                try {
                    await api.put(`/orders/${orderId}/status`, { status: 'Completed' });
                    // Sync user availability in context
                    updateUser({ isAvailable: true });
                    fetchData();
                    toast.success('Order completed! ✨');
                } catch (error) {
                    console.error('Error confirming delivery:', error);
                }
            }
        });
    };

    if (loading && orders.length === 0) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8 pb-20">
            <div>
                <h1 className="text-4xl font-black text-gray-900 tracking-tight">My Deliveries</h1>
                <p className="text-gray-500 mt-2 flex items-center gap-2">
                    <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                    </span>
                    {orders.length} orders ready for you to serve
                </p>
            </div>

            {orders.length === 0 ? (
                <div className="bg-white rounded-3xl p-16 text-center shadow-sm border border-gray-100">
                    <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                        <ShoppingBag size={40} className="text-gray-300" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">No active deliveries</h3>
                    <p className="text-gray-500 mt-2">New orders will appear here once the kitchen marks them as ready.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {orders.map(order => (
                        <div key={order._id} className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col transition-all hover:shadow-md">
                            <div className="p-6 border-b border-gray-50 bg-emerald-50/50 flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Order ID</span>
                                        <span className="px-2 py-0.5 bg-white border border-gray-100 rounded text-xs font-mono font-bold text-gray-600">
                                            #{order._id.slice(-6).toUpperCase()}
                                        </span>
                                    </div>
                                    <h3 className="text-lg font-bold text-gray-900">{order.user?.name || 'Walk-in Customer'}</h3>
                                    {order.table && (
                                        <div className="flex items-center gap-1.5 mt-1">
                                            <MapPin size={14} className="text-brand-orange" />
                                            <span className="text-sm font-black text-brand-orange uppercase">Table {order.table.tableNo}</span>
                                        </div>
                                    )}
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <div className="px-4 py-1.5 rounded-full text-xs font-bold border border-emerald-200 bg-emerald-100 text-emerald-700 flex items-center gap-2">
                                        <PackageCheck size={16} />
                                        READY
                                    </div>
                                    <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${order.paymentType === 'Online' ? 'bg-purple-50 text-purple-600 border-purple-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                                        {order.paymentType} Payment
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 flex-1">
                                <ul className="space-y-4">
                                    {order.orderItems.map((item, idx) => (
                                        <li key={idx} className="flex justify-between items-start">
                                            <div className="flex items-center gap-4">
                                                <span className="w-8 h-8 flex items-center justify-center bg-gray-900 text-white rounded-lg font-bold text-sm shrink-0">
                                                    {item.qty}
                                                </span>
                                                <span className="font-semibold text-gray-700 capitalize">
                                                    {item.name}
                                                </span>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="p-6 bg-white flex flex-col gap-4 border-t border-gray-50">
                                <div className="flex items-center justify-between text-xs text-gray-400 font-medium">
                                    <div className="flex items-center gap-1">
                                        <Clock size={12} />
                                        Ready since: {new Date(order.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                    <div>
                                        {Math.floor((new Date() - new Date(order.updatedAt)) / 60000)} mins ago
                                    </div>
                                </div>

                                <button
                                    onClick={() => confirmDelivery(order._id)}
                                    className={`w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold transition-all transform active:scale-[0.98] shadow-lg ${order.paymentType === 'Cash' ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-200' : 'bg-brand-red hover:bg-red-600 text-white shadow-red-200'}`}
                                >
                                    {order.paymentType === 'Cash' ? (
                                        <>
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
                                            Confirm Payment & Complete
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle size={18} />
                                            Confirm Delivery
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Deliveries;
