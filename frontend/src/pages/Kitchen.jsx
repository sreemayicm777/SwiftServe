import { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import AuthContext from '../context/AuthContext';
import { ChefHat, Clock, CheckCircle, Play, PackageCheck, AlertCircle, ShoppingBasket, Power, PowerOff, MapPin } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const Kitchen = () => {
    const { user } = useContext(AuthContext);
    const { socket } = useNotification();
    const [orders, setOrders] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('orders'); // 'orders' or 'inventory'

    useEffect(() => {
        if (socket) {
            socket.on('new_order', () => {
                fetchData();
            });
            socket.on('order_updated', () => {
                fetchData();
            });
            socket.on('order_cancelled', () => {
                fetchData();
            });

            return () => {
                socket.off('new_order');
                socket.off('order_updated');
                socket.off('order_cancelled');
            };
        }
    }, [socket]);

    useEffect(() => {
        fetchData();
    }, [activeTab]);

    const fetchData = async () => {
        try {
            const [ordersRes, productsRes] = await Promise.all([
                api.get('/orders'),
                api.get('/products')
            ]);

            // Backend returns { orders, page, pages } or an array if older. 
            // We ensure we get the array.
            const ordersArray = ordersRes.data.orders || ordersRes.data;
            const activeOrders = Array.isArray(ordersArray)
                ? ordersArray.filter(order => !['Completed', 'Cancelled'].includes(order.status))
                : [];

            // Backend returns { products, page, pages, total }
            const productsArray = productsRes.data.products || productsRes.data;

            setOrders(activeOrders);
            setProducts(Array.isArray(productsArray) ? productsArray : []);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching data:', error);
            setLoading(false);
        }
    };

    const updateStatus = async (orderId, newStatus) => {
        try {
            await api.put(`/orders/${orderId}/status`, { status: newStatus });
            fetchData();
        } catch (error) {
            console.error('Error updating status:', error);
        }
    };

    const toggleStock = async (productId, currentStock) => {
        try {
            await api.put(`/products/${productId}`, { inStock: !currentStock });
            fetchData();
        } catch (error) {
            console.error('Error toggling stock:', error);
        }
    };

    const getStatusInfo = (status) => {
        switch (status) {
            case 'Pending': return { color: 'bg-amber-100 text-amber-700 border-amber-200', icon: <Clock size={16} />, next: 'Preparing', nextLabel: 'Start Preparing', nextIcon: <Play size={16} /> };
            case 'Preparing': return { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: <ChefHat size={16} />, next: 'Ready', nextLabel: 'Mark as Ready', nextIcon: <PackageCheck size={16} /> };
            case 'Ready': return { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: <PackageCheck size={16} />, next: 'Completed', nextLabel: 'Deliver Order', nextIcon: <CheckCircle size={16} /> };
            default: return { color: 'bg-gray-100 text-gray-700 border-gray-200', icon: <AlertCircle size={16} /> };
        }
    };

    if (loading && orders.length === 0 && products.length === 0) return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red"></div></div>;

    return (
        <div className="space-y-8 pb-20">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 tracking-tight">Kitchen Dashboard</h1>
                    <p className="text-gray-500 mt-2 flex items-center gap-2">
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                        </span>
                        Live updates active • {activeTab === 'orders' ? `${orders.length} orders in queue` : `${products.length} items in menu`}
                    </p>
                </div>

                <div className="bg-white p-1.5 rounded-2xl shadow-sm border border-gray-100 flex gap-2">
                    <button
                        onClick={() => setActiveTab('orders')}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${activeTab === 'orders' ? 'bg-gray-900 text-white shadow-lg shadow-gray-200' : 'text-gray-500 hover:bg-gray-50'}`}
                    >
                        <ChefHat size={18} />
                        Active Orders
                    </button>
                    <button
                        onClick={() => setActiveTab('inventory')}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${activeTab === 'inventory' ? 'bg-gray-900 text-white shadow-lg shadow-gray-200' : 'text-gray-500 hover:bg-gray-50'}`}
                    >
                        <ShoppingBasket size={18} />
                        Menu & Availability
                    </button>
                </div>
            </div>

            {activeTab === 'orders' ? (
                <div className="space-y-6">
                    {/* Out of Stock Quick Management */}
                    {products.some(p => !p.inStock) && (
                        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 shadow-sm">
                            <div className="flex items-center gap-3 mb-4">
                                <AlertCircle className="text-amber-600" size={24} />
                                <h2 className="text-xl font-bold text-amber-900">Attention: Items Out of Stock</h2>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                {products.filter(p => !p.inStock).map(product => (
                                    <button
                                        key={product._id}
                                        onClick={() => toggleStock(product._id, product.inStock)}
                                        className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-amber-200 rounded-xl text-sm font-bold text-amber-900 hover:bg-amber-100 transition-all shadow-sm"
                                    >
                                        <PowerOff size={14} className="text-amber-600" />
                                        {product.name}
                                        <span className="ml-2 px-2 py-0.5 bg-amber-100 text-amber-700 rounded-md text-[10px] uppercase">Mark Available</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {orders.length === 0 ? (
                        <div className="bg-white rounded-3xl p-16 text-center shadow-sm border border-gray-100">
                            <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <ChefHat size={40} className="text-gray-300" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800">All clear!</h3>
                            <p className="text-gray-500 mt-2">No active orders currently. Take a breather!</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {orders.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).map(order => {
                                const statusInfo = getStatusInfo(order.status);
                                return (
                                    <div key={order._id} className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col transition-all hover:shadow-md">
                                        <div className="p-6 border-b border-gray-50 bg-gray-50/50 flex justify-between items-start">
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
                                            <div className={`px-4 py-1.5 rounded-full text-xs font-bold border flex items-center gap-2 ${statusInfo.color}`}>
                                                {statusInfo.icon}
                                                {order.status}
                                            </div>
                                        </div>

                                        <div className="p-6 flex-1">
                                            <ul className="space-y-4">
                                                {order.orderItems.map((item, idx) => (
                                                    <li key={idx} className="flex justify-between items-start group">
                                                        <div className="flex items-center gap-4">
                                                            <span className="w-8 h-8 flex items-center justify-center bg-gray-900 text-white rounded-lg font-bold text-sm shrink-0">
                                                                {item.qty}
                                                            </span>
                                                            <span className="font-semibold text-gray-700 group-hover:text-brand-red transition-colors capitalize">
                                                                {item.name}
                                                            </span>
                                                        </div>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <div className="p-6 bg-white flex flex-col gap-4">
                                            <div className="flex items-center justify-between text-xs text-gray-400 font-medium">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-1">
                                                        <Clock size={12} />
                                                        Ordered {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </div>
                                                    {order.assignedStaff && (
                                                        <div className="flex items-center gap-1 text-brand-orange font-bold uppercase tracking-wider mt-1">
                                                            <ChefHat size={12} />
                                                            Assigned to: {order.assignedStaff.name}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="text-right">
                                                    <div>{Math.floor((new Date() - new Date(order.createdAt)) / 60000)} mins ago</div>
                                                    {order.status === 'Ready' && !order.assignedStaff && (
                                                        <div className="text-red-500 font-bold mt-1">No Staff Available</div>
                                                    )}
                                                </div>
                                            </div>

                                            {statusInfo.next && (
                                                <>
                                                    {order.status === 'Ready' && user?.role === 'kitchen' ? (
                                                        <div className="w-full flex items-center justify-center gap-3 bg-emerald-50 text-emerald-600 py-4 rounded-2xl font-bold border border-emerald-100">
                                                            <Clock size={18} />
                                                            Waiting for Staff Delivery
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => updateStatus(order._id, statusInfo.next)}
                                                            className="w-full flex items-center justify-center gap-3 bg-gray-900 hover:bg-brand-red text-white py-4 rounded-2xl font-bold transition-all transform active:scale-[0.98] shadow-lg shadow-gray-200"
                                                        >
                                                            {statusInfo.nextIcon}
                                                            {statusInfo.nextLabel}
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            ) : (
                <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50/50 border-b border-gray-100">
                                    <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Dish Name</th>
                                    <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Category</th>
                                    <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Price</th>
                                    <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest text-right">Availability</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {products.map(product => (
                                    <tr key={product._id} className="hover:bg-gray-50/30 transition-colors">
                                        <td className="p-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center text-xl overflow-hidden shrink-0">
                                                    {product.image ? (
                                                        <img
                                                            src={product.image.startsWith('http') ? product.image : `http://localhost:5000${product.image}`}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : '🍽️'}
                                                </div>
                                                <span className="font-bold text-gray-800">{product.name}</span>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <span className="px-3 py-1 bg-gray-100 rounded-full text-xs font-bold text-gray-500 uppercase tracking-wider">
                                                {product.category?.name || 'Dish'}
                                            </span>
                                        </td>
                                        <td className="p-6 font-bold text-gray-900">₹{product.price.toFixed(2)}</td>
                                        <td className="p-6 text-right">
                                            <button
                                                onClick={() => toggleStock(product._id, product.inStock)}
                                                className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all ${product.inStock
                                                    ? 'bg-green-50 text-green-600 hover:bg-green-100'
                                                    : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
                                            >
                                                {product.inStock ? <Power size={16} /> : <PowerOff size={16} />}
                                                {product.inStock ? 'Available' : 'Out of Stock'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Kitchen;
