import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Calendar, Clock, Users, MapPin, CheckCircle, XCircle, AlertCircle, Layers, Utensils } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const MyBookings = () => {
    const { showModal, showConfirm } = useNotification();
    const navigate = useNavigate();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        fetchMyBookings();
    }, [page]);

    const fetchMyBookings = async () => {
        try {
            const { data } = await api.get(`/bookings/my?page=${page}`);
            setBookings(data.bookings);
            setPages(data.pages);
            setTotal(data.total);

            // Cleanup local table session if booking is completed
            const currentTable = JSON.parse(localStorage.getItem('selectedTable'));
            if (currentTable) {
                const completedSession = data.find(b =>
                    b.status === 'Dining Completed' &&
                    b.table &&
                    b.table._id === currentTable._id
                );
                if (completedSession) {
                    localStorage.removeItem('selectedTable');
                }
            }
        } catch (error) {
            console.error("Error fetching bookings:", error);
        }
        setLoading(false);
    };

    const handleActivate = async (id) => {
        try {
            const { data } = await api.put(`/bookings/${id}/activate`);
            // Store table in localStorage so Menu.jsx can pick it up
            localStorage.setItem('selectedTable', JSON.stringify(data.table));
            navigate('/menu');
        } catch (error) {
            showModal({ title: 'Activation Failed', message: error.response?.data?.message || "Failed to activate booking. Please try again or contact staff.", type: 'danger' });
        }
    };

    const handleCompleteDining = async (id) => {
        showConfirm({
            title: 'Finish Dining',
            message: 'Are you sure you want to finish your dining session? This will release your table.',
            type: 'warning',
            confirmLabel: 'Finish',
            onConfirm: async () => {
                try {
                    await api.put(`/bookings/${id}/complete`);
                    fetchMyBookings();
                } catch (error) {
                    showModal({ title: 'Error', message: error.response?.data?.message || "Failed to complete dining session.", type: 'danger' });
                }
            }
        });
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Confirmed': return 'bg-green-100 text-green-700 border-green-200';
            case 'Rejected': return 'bg-red-100 text-red-700 border-red-200';
            case 'Cancelled': return 'bg-gray-100 text-gray-700 border-gray-200';
            case 'Dining Completed': return 'bg-indigo-100 text-indigo-700 border-indigo-200';
            default: return 'bg-amber-100 text-amber-700 border-amber-200';
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'Confirmed': return <CheckCircle size={14} />;
            case 'Rejected': return <XCircle size={14} />;
            case 'Cancelled': return <XCircle size={14} />;
            default: return <AlertCircle size={14} />;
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
                <h1 className="text-4xl font-black text-gray-900 tracking-tight">My Reservations</h1>
                <p className="text-gray-500 mt-2">Track your upcoming table bookings.</p>
            </div>

            {bookings.length === 0 ? (
                <div className="bg-white rounded-3xl p-16 text-center shadow-sm border border-gray-100">
                    <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Calendar size={40} className="text-gray-300" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">No reservations found</h3>
                    <p className="text-gray-500 mt-2">Book a table in advance to see it here.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {bookings.map(booking => (
                        <div key={booking._id} className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col transition-all hover:shadow-md">
                            <div className="p-6 border-b border-gray-50 bg-gray-50/50 flex justify-between items-start">
                                <div>
                                    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border mb-3 ${getStatusColor(booking.status)}`}>
                                        {getStatusIcon(booking.status)}
                                        {booking.status}
                                    </div>
                                    <h3 className="text-2xl font-black text-gray-900">
                                        {new Date(booking.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                    </h3>
                                    <p className="text-gray-500 font-bold">{booking.timeSlot}</p>
                                </div>
                                <div className="p-3 bg-white rounded-2xl shadow-sm border border-gray-100">
                                    <Users size={20} className="text-brand-red" />
                                    <p className="text-center font-black text-xs mt-1">{booking.guests}</p>
                                </div>
                            </div>

                            <div className="p-6 space-y-4 flex-1">
                                {booking.table ? (
                                    <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded-2xl">
                                        <MapPin size={18} className="text-brand-red" />
                                        <span className="font-bold">Table {booking.table.tableNo}</span>
                                    </div>
                                ) : booking.isCustomTable ? (
                                    <div className="flex items-center gap-3 text-amber-700 bg-amber-50 p-3 rounded-2xl border border-amber-100">
                                        <Layers size={18} />
                                        <span className="text-sm font-bold">Custom Arrangement Requested</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-3 text-gray-400 italic bg-gray-50/50 p-3 rounded-2xl">
                                        <MapPin size={18} />
                                        <span className="text-sm">Table assigned upon arrival</span>
                                    </div>
                                )}

                                {booking.specialRequests && (
                                    <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100/50">
                                        <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest mb-1">Special Request</p>
                                        <p className="text-sm text-gray-600 font-medium leading-relaxed italic">"{booking.specialRequests}"</p>
                                    </div>
                                )}
                            </div>

                            <div className="px-6 py-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between">
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest whitespace-nowrap">
                                    Booked on {new Date(booking.createdAt).toLocaleDateString()}
                                </p>
                                {booking.status === 'Confirmed' && !booking.isActivated && (
                                    <button
                                        onClick={() => handleActivate(booking._id)}
                                        className="flex items-center gap-2 bg-brand-red text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-brand-red/20 hover:scale-105 active:scale-95 transition-all"
                                    >
                                        <Utensils size={14} />
                                        Check In & Order
                                    </button>
                                )}
                                {booking.isActivated && booking.status !== 'Dining Completed' && (
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => navigate('/menu')}
                                            className="flex items-center gap-2 bg-emerald-500 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-lg shadow-emerald-200 hover:scale-105 active:scale-95 transition-all"
                                        >
                                            <Utensils size={12} />
                                            Go to Menu
                                        </button>
                                        <button
                                            onClick={() => handleCompleteDining(booking._id)}
                                            className="flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-lg shadow-gray-200 hover:scale-105 active:scale-95 transition-all"
                                        >
                                            <CheckCircle size={12} />
                                            Finish Dining
                                        </button>
                                    </div>
                                )}
                                {booking.status === 'Dining Completed' && (
                                    <div className="flex items-center gap-1.5 text-indigo-600 font-black text-[10px] uppercase tracking-widest bg-indigo-50 px-3 py-2 rounded-xl border border-indigo-100">
                                        <CheckCircle size={14} />
                                        Dining Completed
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Pagination Controls */}
            {!loading && pages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-10">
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

export default MyBookings;
