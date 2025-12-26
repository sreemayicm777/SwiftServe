import { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import AuthContext from '../context/AuthContext';
import { ShoppingBag, Clock, CheckCircle, XCircle, ChevronDown, ChevronUp, MapPin } from 'lucide-react';

const DeliveryHistory = () => {
    const { user } = useContext(AuthContext);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedOrder, setExpandedOrder] = useState(null);

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const { data } = await api.get('/orders/staff');
            setOrders(data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching delivery history:', error);
            setLoading(false);
        }
    };

    const toggleOrder = (id) => {
        setExpandedOrder(expandedOrder === id ? null : id);
    };

    const getStatusStyles = (status) => {
        switch (status) {
            case 'Completed': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
            case 'Cancelled': return 'bg-red-50 text-red-600 border-red-100';
            case 'Ready': return 'bg-blue-50 text-blue-600 border-blue-100';
            default: return 'bg-amber-50 text-amber-600 border-amber-100';
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8 pb-20">
            <div>
                <h1 className="text-4xl font-black text-gray-900 tracking-tight">Delivery History</h1>
                <p className="text-gray-500 mt-2">View all your past assignments and completed deliveries.</p>
            </div>

            {orders.length === 0 ? (
                <div className="bg-white rounded-3xl p-16 text-center shadow-sm border border-gray-100">
                    <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Clock size={40} className="text-gray-300" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">No history found</h3>
                    <p className="text-gray-500 mt-2">Your completed deliveries will appear here.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {orders.map(order => (
                        <div key={order._id} className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden transition-all hover:shadow-md">
                            <div
                                className="p-6 flex flex-col md:flex-row justify-between items-center cursor-pointer hover:bg-gray-50/50"
                                onClick={() => toggleOrder(order._id)}
                            >
                                <div className="flex items-center gap-6 w-full md:w-auto mb-4 md:mb-0">
                                    <div className={`p-4 rounded-2xl ${order.status === 'Completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-50 text-gray-400'}`}>
                                        <ShoppingBag size={24} />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Order ID</span>
                                            <span className="px-2 py-0.5 bg-gray-100 rounded text-xs font-mono font-bold text-gray-600">
                                                #{order._id.slice(-6).toUpperCase()}
                                            </span>
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-900">{order.user?.name || 'Walk-in Customer'}</h3>
                                        {order.table && (
                                            <div className="flex items-center gap-1.5 mt-1 text-emerald-600">
                                                <MapPin size={12} />
                                                <span className="text-xs font-black uppercase tracking-wider">Table {order.table.tableNo}</span>
                                            </div>
                                        )}
                                        <p className="text-xs text-gray-400">
                                            {new Date(order.updatedAt).toLocaleDateString()} at {new Date(order.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
                                    <div className="text-right hidden sm:block">
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Payment</p>
                                        <span className={`text-xs font-black uppercase px-2 py-1 rounded ${order.paymentStatus === 'Paid' ? 'text-emerald-600 bg-emerald-50' : 'text-red-600 bg-red-50'}`}>
                                            {order.paymentType} • {order.paymentStatus}
                                        </span>
                                    </div>
                                    <div className={`px-4 py-2 rounded-full text-xs font-bold border flex items-center gap-2 ${getStatusStyles(order.status)}`}>
                                        {order.status === 'Completed' ? <CheckCircle size={14} /> : <Clock size={14} />}
                                        {order.status.toUpperCase()}
                                    </div>
                                    <span className="text-xl font-black text-gray-900">₹{order.totalPrice.toFixed(2)}</span>
                                    <div className="text-gray-300">
                                        {expandedOrder === order._id ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                                    </div>
                                </div>
                            </div>

                            {expandedOrder === order._id && (
                                <div className="px-6 pb-6 pt-2 border-t border-gray-50 bg-gray-50/30 animate-fade-in-down">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
                                        <div>
                                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Items Ordered</h4>
                                            <div className="space-y-3">
                                                {order.orderItems.map((item, idx) => (
                                                    <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-2xl shadow-sm border border-gray-100">
                                                        <div className="flex items-center gap-3">
                                                            <span className="w-8 h-8 flex items-center justify-center bg-gray-900 text-white rounded-lg font-bold text-xs">
                                                                {item.qty}
                                                            </span>
                                                            <span className="font-semibold text-gray-700 text-sm capitalize">{item.name}</span>
                                                        </div>
                                                        <span className="text-gray-400 text-sm font-bold">₹{(item.qty * item.price).toFixed(2)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="space-y-6">
                                            <div>
                                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Assignment Info</h4>
                                                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                                                    <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                                                        <Clock size={20} />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-gray-400">Order Ready Since</p>
                                                        <p className="font-bold text-gray-800">{new Date(order.createdAt).toLocaleTimeString()}</p>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="p-4 bg-emerald-500 rounded-2xl text-white shadow-lg shadow-emerald-200">
                                                <div className="flex justify-between items-center">
                                                    <div>
                                                        <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest">Total Earned</p>
                                                        <p className="text-2xl font-black">₹{order.totalPrice.toFixed(2)}</p>
                                                    </div>
                                                    <CheckCircle size={32} className="text-white/30" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default DeliveryHistory;
