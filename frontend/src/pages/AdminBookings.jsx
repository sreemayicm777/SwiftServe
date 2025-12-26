import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Calendar, Clock, Users, Check, X, AlertCircle, ShoppingBag } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const AdminBookings = () => {
    const { socket, showModal, showConfirm } = useNotification();
    const [bookings, setBookings] = useState([]);
    const [tables, setTables] = useState([]);
    const [assignedTables, setAssignedTables] = useState({}); // { bookingId: tableId }
    const [dynamicTableMode, setDynamicTableMode] = useState({}); // { bookingId: boolean }
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [keyword, setKeyword] = useState('');
    const [dateFilter, setDateFilter] = useState('');

    const isCapacityInsufficient = (booking, tableId) => {
        if (!tableId) return false;
        const table = tables.find(t => t._id === tableId);
        return table && table.capacity < booking.guests;
    };

    useEffect(() => {
        if (socket) {
            socket.on('new_reservation', () => {
                fetchAllBookings();
            });
            return () => socket.off('new_reservation');
        }
    }, [socket]);

    useEffect(() => {
        fetchAllBookings();
    }, [page, keyword, dateFilter]);

    useEffect(() => {
        fetchTables();
    }, []);

    const fetchTables = async () => {
        try {
            const { data } = await api.get('/tables');
            setTables(data);
        } catch (error) {
            console.error("Error fetching tables:", error);
        }
    };

    const fetchAllBookings = async () => {
        try {
            const { data } = await api.get(`/bookings?page=${page}&keyword=${keyword}&date=${dateFilter}`);
            setBookings(data.bookings);
            setPages(data.pages);
            setTotal(data.total);
        } catch (error) {
            console.error("Error fetching bookings:", error);
        }
        setLoading(false);
    };

    const handleCompleteDining = async (id) => {
        showConfirm({
            title: 'Complete Dining',
            message: 'Are you sure you want to complete this dining session? This will release the table for new guests.',
            type: 'warning',
            confirmLabel: 'Complete',
            onConfirm: async () => {
                try {
                    await api.put(`/bookings/${id}/complete`);
                    fetchAllBookings();
                    fetchTables();
                    toast.success('Dining session completed');
                } catch (error) {
                    showModal({ title: 'Error', message: 'Failed to complete dining session.', type: 'danger' });
                }
            }
        });
    };

    const handleStatusUpdate = async (id, status) => {
        const tableId = assignedTables[id];
        const createDynamicTable = dynamicTableMode[id];

        if (status === 'Confirmed' && !tableId && !createDynamicTable && !bookings.find(b => b._id === id).table) {
            showModal({
                title: 'Table Required',
                message: 'Please assign a table or create a dynamic one before confirming this booking.',
                type: 'warning'
            });
            return;
        }

        showConfirm({
            title: 'Update Status',
            message: `Are you sure you want to mark this booking as ${status}?`,
            type: status === 'Rejected' || status === 'Cancelled' ? 'danger' : 'warning',
            confirmLabel: status,
            onConfirm: async () => {
                try {
                    await api.put(`/bookings/${id}/status`, { status, tableId, createDynamicTable });
                    setDynamicTableMode({ ...dynamicTableMode, [id]: false });
                    fetchAllBookings();
                    fetchTables();
                    toast.success(`Booking ${status}`);
                } catch (error) {
                    showModal({ title: 'Update Failed', message: 'Failed to update booking status.', type: 'danger' });
                }
            }
        });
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
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 tracking-tight">Reservations</h1>
                    <p className="text-gray-500 mt-2">Manage and approve guest booking requests.</p>
                </div>
                <div className="flex gap-4 items-end">
                    <div className="relative group">
                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Search Guest</label>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Name or request..."
                                value={keyword}
                                onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
                                className="pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-red/50 transition-all w-64 text-sm"
                            />
                            <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        </div>
                    </div>
                    <div className="relative group">
                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Filter Date</label>
                        <div className="relative">
                            <input
                                type="date"
                                value={dateFilter}
                                onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
                                className="pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-red/50 transition-all text-sm bg-white"
                            />
                            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        </div>
                    </div>
                    <div className="bg-brand-red/10 px-4 py-2.5 rounded-2xl h-fit">
                        <span className="text-brand-red font-black text-sm">
                            {total} Total Bookings
                        </span>
                    </div>
                </div>

                {/* Pagination */}
                {pages > 1 && (
                    <div className="bg-gray-50/50 px-6 py-4 border-t border-gray-100 flex items-center justify-between">
                        <div className="text-sm text-gray-500 font-medium">
                            Showing page <span className="font-black text-gray-900">{page}</span> of <span className="font-black text-gray-900">{pages}</span>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                                disabled={page === 1}
                                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border transition-all ${page === 1 ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed' : 'bg-white border-gray-200 text-gray-700 hover:border-brand-red hover:text-brand-red shadow-sm'}`}
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => setPage(prev => Math.min(prev + 1, pages))}
                                disabled={page === pages}
                                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border transition-all ${page === pages ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed' : 'bg-white border-gray-200 text-gray-700 hover:border-brand-red hover:text-brand-red shadow-sm'}`}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="bg-white rounded-3xl shadow-xl shadow-gray-100 border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50/50 border-b border-gray-100">
                                <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Guest</th>
                                <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Date & Time</th>
                                <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Details</th>
                                <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                                <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {bookings.map(booking => (
                                <tr key={booking._id} className="hover:bg-gray-50/30 transition-colors">
                                    <td className="p-6">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center text-white font-black text-sm uppercase">
                                                {booking.user?.name?.charAt(0) || '?'}
                                            </div>
                                            <div>
                                                <p className="font-bold text-gray-900">{booking.user?.name || 'Unknown'}</p>
                                                <p className="text-xs text-gray-400">{booking.user?.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-6">
                                        <div className="flex items-center gap-2 text-gray-900 font-bold mb-1">
                                            <Calendar size={14} className="text-brand-red" />
                                            {new Date(booking.date).toLocaleDateString()}
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
                                            <Clock size={14} />
                                            {booking.timeSlot}
                                        </div>
                                    </td>
                                    <td className="p-6">
                                        <div className="flex items-center gap-4 mb-2">
                                            <span className="flex items-center gap-1.5 text-sm font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded-lg">
                                                <Users size={14} /> {booking.guests}
                                            </span>
                                            {booking.table && (
                                                <span className="flex items-center gap-1.5 text-sm font-bold text-brand-red bg-brand-red/10 px-2 py-1 rounded-lg">
                                                    <ShoppingBag size={14} /> Table {booking.table.tableNo}
                                                </span>
                                            )}
                                            {booking.isCustomTable && !booking.table && (
                                                <span className="flex items-center gap-1.5 text-[10px] font-black text-amber-600 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200 animate-pulse">
                                                    CUSTOM ARRANGEMENT REQUIRED
                                                </span>
                                            )}
                                        </div>
                                        {booking.specialRequests && (
                                            <p className="text-xs text-gray-500 italic max-w-xs line-clamp-2">
                                                "{booking.specialRequests}"
                                            </p>
                                        )}
                                    </td>
                                    <td className="p-6">
                                        <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${booking.status === 'Confirmed' ? 'bg-green-50 text-green-700 border-green-100' :
                                            booking.status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-100' :
                                                booking.status === 'Cancelled' ? 'bg-gray-50 text-gray-400 border-gray-100' :
                                                    booking.status === 'Dining Completed' ? 'bg-indigo-50 text-indigo-700 border-indigo-100' :
                                                        'bg-amber-50 text-amber-700 border-amber-100'
                                            }`}>
                                            {booking.status}
                                        </span>
                                    </td>
                                    <td className="p-6 text-right">
                                        {booking.isActivated && booking.status !== 'Dining Completed' && (
                                            <button
                                                onClick={() => handleCompleteDining(booking._id)}
                                                className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-colors mr-3"
                                            >
                                                Finish Dining
                                            </button>
                                        )}
                                        {booking.status === 'Pending' && (
                                            <div className="flex justify-end items-center gap-3">
                                                {!booking.table && (
                                                    <div className="flex flex-col items-end gap-1">
                                                        <div className="flex items-center gap-2">
                                                            {!dynamicTableMode[booking._id] ? (
                                                                <>
                                                                    <select
                                                                        className={`text-xs font-bold bg-gray-50 border ${isCapacityInsufficient(booking, assignedTables[booking._id]) ? 'border-amber-500 ring-2 ring-amber-100' : 'border-gray-200'} rounded-lg px-2 py-1 outline-none focus:border-brand-red transition-all`}
                                                                        value={assignedTables[booking._id] || ''}
                                                                        onChange={(e) => setAssignedTables({ ...assignedTables, [booking._id]: e.target.value })}
                                                                    >
                                                                        <option value="">Assign Table</option>
                                                                        {tables.filter(t => t.status === 'available').map(table => (
                                                                            <option key={table._id} value={table._id}>
                                                                                T-{table.tableNo} (Cap: {table.capacity})
                                                                            </option>
                                                                        ))}
                                                                    </select>
                                                                    <button
                                                                        onClick={() => setDynamicTableMode({ ...dynamicTableMode, [booking._id]: true })}
                                                                        className="text-[10px] font-black text-brand-red border border-brand-red/20 px-2 py-1 rounded-lg hover:bg-brand-red hover:text-white transition-all"
                                                                        title="Create a temporary custom table"
                                                                    >
                                                                        CUSTOM
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-2 py-1 rounded-lg">
                                                                    <span className="text-[10px] font-black text-amber-700">DYNAMIC TABLE</span>
                                                                    <button
                                                                        onClick={() => setDynamicTableMode({ ...dynamicTableMode, [booking._id]: false })}
                                                                        className="text-amber-700 hover:text-amber-900"
                                                                    >
                                                                        <X size={12} />
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                        {isCapacityInsufficient(booking, assignedTables[booking._id]) && (
                                                            <p className="text-[8px] font-black text-amber-600 uppercase tracking-tighter">
                                                                Cap. Insufficient
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                                <button
                                                    onClick={() => handleStatusUpdate(booking._id, 'Confirmed')}
                                                    className="w-10 h-10 bg-green-500 text-white rounded-xl shadow-lg shadow-green-200 hover:scale-110 active:scale-95 transition-all flex items-center justify-center shrink-0"
                                                    title="Confirm"
                                                >
                                                    <Check size={20} />
                                                </button>
                                                <button
                                                    onClick={() => handleStatusUpdate(booking._id, 'Rejected')}
                                                    className="w-10 h-10 bg-red-500 text-white rounded-xl shadow-lg shadow-red-200 hover:scale-110 active:scale-95 transition-all flex items-center justify-center shrink-0"
                                                    title="Reject"
                                                >
                                                    <X size={20} />
                                                </button>
                                            </div>
                                        )}
                                        {booking.status !== 'Pending' && (
                                            <button
                                                onClick={() => handleStatusUpdate(booking._id, 'Pending')}
                                                className="text-[10px] font-black text-gray-400 hover:text-gray-600 uppercase tracking-widest"
                                            >
                                                Undo
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {bookings.length === 0 && (
                    <div className="p-20 text-center text-gray-400">
                        <AlertCircle size={48} className="mx-auto mb-4 opacity-20" />
                        <p className="font-bold">No reservation requests yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminBookings;
