import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Search, ShoppingBag, ChevronLeft, ChevronRight, Calendar, User, MapPin } from 'lucide-react';

const Orders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [keyword, setKeyword] = useState('');
    const [searchInput, setSearchInput] = useState('');

    useEffect(() => {
        fetchOrders();
    }, [page, keyword]);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const { data } = await api.get(`/orders?pageNumber=${page}&keyword=${keyword}`);
            // Backend returns { orders, page, pages }
            setOrders(data.orders || []);
            setPages(data.pages || 1);
        } catch (error) {
            console.error('Error fetching orders:', error);
            setOrders([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setKeyword(searchInput);
        setPage(1);
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completed': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
            case 'Pending': return 'bg-amber-100 text-amber-700 border-amber-200';
            case 'Cancelled': return 'bg-rose-100 text-rose-700 border-rose-200';
            case 'Preparing': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'Ready': return 'bg-purple-100 text-purple-700 border-purple-200';
            default: return 'bg-gray-100 text-gray-700 border-gray-200';
        }
    };

    return (
        <div className="space-y-8 pb-20">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 tracking-tight">Order History</h1>
                    <p className="text-gray-500 mt-2">Manage and track all restaurant orders</p>
                </div>

                <form onSubmit={handleSearch} className="relative w-full md:w-96">
                    <input
                        type="text"
                        placeholder="Search by Order ID..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        className="w-full bg-white border-2 border-gray-100 rounded-2xl py-4 pl-12 pr-4 font-bold text-gray-900 focus:border-brand-red outline-none transition-all shadow-sm"
                    />
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                </form>
            </div>

            <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50/50 border-b border-gray-100">
                                <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Order Details</th>
                                <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Customer & Location</th>
                                <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Items</th>
                                <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Amount</th>
                                <th className="p-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="p-20 text-center">
                                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red mx-auto"></div>
                                    </td>
                                </tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="p-20 text-center">
                                        <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <ShoppingBag size={40} className="text-gray-300" />
                                        </div>
                                        <h3 className="text-xl font-bold text-gray-800">No orders found</h3>
                                        <p className="text-gray-500 mt-1">Try adjusting your search or filters</p>
                                    </td>
                                </tr>
                            ) : (
                                orders.map(order => (
                                    <tr key={order._id} className="hover:bg-gray-50/30 transition-colors">
                                        <td className="p-6">
                                            <div className="flex flex-col gap-1">
                                                <span className="px-2 py-0.5 w-fit bg-gray-100 rounded text-[10px] font-mono font-black text-gray-500">
                                                    #{order._id.toUpperCase()}
                                                </span>
                                                <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                                                    <Calendar size={14} />
                                                    {new Date(order.createdAt).toLocaleDateString()}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2 font-bold text-gray-900">
                                                    <User size={14} className="text-gray-400" />
                                                    {order.user?.name || 'Walk-in Customer'}
                                                </div>
                                                <div className="flex items-center gap-2 text-sm font-black text-brand-orange uppercase">
                                                    <MapPin size={14} />
                                                    {order.table?.tableNo ? `Table ${order.table.tableNo}` : 'Takeaway'}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex flex-col gap-1 max-w-xs">
                                                <div className="text-sm font-bold text-gray-700 truncate">
                                                    {order.orderItems.map(i => `${i.qty}x ${i.name}`).join(', ')}
                                                </div>
                                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                                    {order.orderItems.length} {order.orderItems.length === 1 ? 'Item' : 'Items'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-lg font-black text-gray-900">₹{order.totalPrice.toFixed(2)}</span>
                                                <span className={`text-[10px] font-black uppercase tracking-widest ${order.paymentStatus === 'Paid' ? 'text-emerald-500' : 'text-rose-500'}`}>
                                                    {order.paymentType} • {order.paymentStatus}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <span className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border ${getStatusColor(order.status)}`}>
                                                {order.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {!loading && pages > 1 && (
                    <div className="p-6 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
                        <p className="text-sm font-bold text-gray-500">
                            Showing page <span className="text-gray-900">{page}</span> of <span className="text-gray-900">{pages}</span>
                        </p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                                disabled={page === 1}
                                className={`p-2 rounded-xl border-2 transition-all ${page === 1 ? 'bg-white border-gray-100 text-gray-300 cursor-not-allowed' : 'bg-white border-gray-100 text-gray-900 hover:border-brand-red hover:text-brand-red active:scale-95'}`}
                            >
                                <ChevronLeft size={20} />
                            </button>
                            <button
                                onClick={() => setPage(prev => Math.min(prev + 1, pages))}
                                disabled={page === pages}
                                className={`p-2 rounded-xl border-2 transition-all ${page === pages ? 'bg-white border-gray-100 text-gray-300 cursor-not-allowed' : 'bg-white border-gray-100 text-gray-900 hover:border-brand-red hover:text-brand-red active:scale-95'}`}
                            >
                                <ChevronRight size={20} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Orders;
