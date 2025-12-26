import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Clock, CheckCircle, XCircle, ShoppingBag, ChevronDown, ChevronUp, Star } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import ReviewModal from '../components/ReviewModal';

const MyOrders = () => {
    const { socket } = useNotification();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [expandedOrder, setExpandedOrder] = useState(null);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [reviewModalOpen, setReviewModalOpen] = useState(false);
    const [selectedProductId, setSelectedProductId] = useState(null);

    useEffect(() => {
        if (socket) {
            socket.on('order_status_update', () => {
                fetchOrders();
            });
            return () => socket.off('order_status_update');
        }
    }, [socket]);

    useEffect(() => {
        fetchOrders();
    }, [page]);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const { data } = await api.get(`/orders/myorders?page=${page}`);
            setOrders(data.orders);
            setPages(data.pages);
            setTotal(data.total);
        } catch (error) {
            console.error("Error fetching orders:", error);
        }
        setLoading(false);
    };

    const toggleOrder = (id) => {
        if (expandedOrder === id) {
            setExpandedOrder(null);
        } else {
            setExpandedOrder(id);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completed': return 'bg-green-100 text-green-700 border-green-200';
            case 'Cancelled': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'Completed': return <CheckCircle size={16} />;
            case 'Cancelled': return <XCircle size={16} />;
            default: return <Clock size={16} />;
        }
    };

    return (
        <div>
            <h1 className="text-3xl font-bold mb-6 text-gray-800 flex items-center gap-3">
                <ShoppingBag className="text-brand-red" /> My Orders
            </h1>

            {loading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red"></div>
                </div>
            ) : orders.length === 0 ? (
                <div className="bg-white rounded-xl shadow-lg p-10 text-center">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <ShoppingBag size={40} className="text-gray-400" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-700 mb-2">No Orders Yet</h2>
                    <p className="text-gray-500">Looks like you haven't placed any orders yet.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {orders.map(order => (
                        <div key={order._id} className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden transition-all hover:shadow-lg">
                            <div
                                className="p-4 flex flex-col md:flex-row justify-between items-center cursor-pointer hover:bg-gray-50"
                                onClick={() => toggleOrder(order._id)}
                            >
                                <div className="flex items-center gap-4 w-full md:w-auto mb-4 md:mb-0">
                                    <div className="bg-gray-100 p-3 rounded-lg">
                                        <ShoppingBag size={24} className="text-gray-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-800">Order #{order._id.slice(-6).toUpperCase()}</h3>
                                        <p className="text-xs text-gray-500">
                                            {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString()}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border ${getStatusColor(order.status)}`}>
                                        {getStatusIcon(order.status)}
                                        {order.status}
                                    </span>
                                    <span className="font-bold text-lg text-gray-800">₹{order.totalPrice}</span>
                                    <div className="text-gray-400">
                                        {expandedOrder === order._id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                    </div>
                                </div>
                            </div>

                            {/* Expanded Details */}
                            {expandedOrder === order._id && (
                                <div className="p-4 border-t bg-gray-50 animate-fade-in-down">
                                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-3 mb-4 bg-white rounded-lg border border-gray-100 gap-4">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${order.paymentType === 'Online' ? 'bg-purple-100 text-purple-600' : 'bg-amber-100 text-amber-600'}`}>
                                                {order.paymentType === 'Online' ? (
                                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="5" rx="2" /><line x1="2" x2="22" y1="10" y2="10" /></svg>
                                                ) : (
                                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
                                                )}
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Payment Method</p>
                                                <p className="font-bold text-gray-800">{order.paymentType}</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col md:items-end">
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Payment Status</p>
                                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${order.paymentStatus === 'Paid' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                                {order.paymentStatus}
                                            </span>
                                        </div>
                                    </div>

                                    <h4 className="font-bold text-gray-600 text-sm uppercase tracking-wider mb-3">Items Ordered</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {order.orderItems.map((item, index) => (
                                            <div key={index} className="flex items-center gap-3 bg-white p-2 rounded border">
                                                {item.image ? (
                                                    <img
                                                        src={item.image.startsWith('http') ? item.image : `http://localhost:5000${item.image}`}
                                                        alt={item.name}
                                                        className="w-12 h-12 rounded object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center text-xl">🍽️</div>
                                                )}
                                                <div>
                                                    <p className="font-bold text-gray-800 text-sm">{item.name}</p>
                                                    <p className="text-xs text-gray-500">Qty: {item.qty} x ₹{item.price}</p>
                                                </div>
                                                <div className="ml-auto flex flex-col items-end gap-2">
                                                    <div className="font-bold text-gray-700 text-sm">
                                                        ₹{item.qty * item.price}
                                                    </div>
                                                    {order.status === 'Completed' && (
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setSelectedProductId(item.product);
                                                                setReviewModalOpen(true);
                                                            }}
                                                            className="flex items-center gap-1 text-[10px] font-bold text-brand-red bg-red-50 hover:bg-red-100 px-2 py-1 rounded-full transition-colors uppercase tracking-wider border border-red-100"
                                                        >
                                                            <Star size={10} className="fill-brand-red" /> Rate Dish
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            <ReviewModal
                isOpen={reviewModalOpen}
                onClose={() => setReviewModalOpen(false)}
                productId={selectedProductId}
            />

            {/* Pagination Controls */}
            {!loading && pages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-10 mb-20">
                    <button
                        onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                        disabled={page === 1}
                        className={`px-6 py-2 rounded-xl font-bold transition-all ${page === 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white border-2 border-brand-red text-brand-red hover:bg-red-50 active:scale-95 shadow-md'}`}
                    >
                        Previous
                    </button>
                    <span className="font-bold text-gray-700">
                        Page {page} of {pages}
                    </span>
                    <button
                        onClick={() => setPage(prev => Math.min(prev + 1, pages))}
                        disabled={page === pages}
                        className={`px-6 py-2 rounded-xl font-bold transition-all ${page === pages ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white border-2 border-brand-red text-brand-red hover:bg-red-50 active:scale-95 shadow-md'}`}
                    >
                        Next
                    </button>
                </div>
            )}
        </div>
    );
};

export default MyOrders;
