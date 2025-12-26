import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Calendar, Clock, Users, MessageSquare, CheckCircle, ShoppingBag } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const AdvancedBooking = () => {
    const { showModal } = useNotification();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        date: '',
        timeSlot: '',
        guests: 2,
        specialRequests: '',
        tableId: '',
        isCustomTable: false
    });
    const [tables, setTables] = useState([]);
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);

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

    const handleChange = (e) => {
        if (e.target.name === 'tableId') {
            const isCustom = e.target.value === 'custom';
            setFormData({
                ...formData,
                tableId: isCustom ? '' : e.target.value,
                isCustomTable: isCustom
            });
        } else {
            setFormData({ ...formData, [e.target.name]: e.target.value });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Manual validation to prevent native browser tooltips
        if (!formData.date) {
            showModal({ title: 'Validation Error', message: 'Please select a date for your booking.', type: 'warning' });
            return;
        }

        const today = new Date().toISOString().split('T')[0];
        if (formData.date < today) {
            showModal({ title: 'Invalid Date', message: 'Please select a future date for your booking.', type: 'warning' });
            return;
        }

        if (!formData.timeSlot) {
            showModal({ title: 'Validation Error', message: 'Please select a time slot.', type: 'warning' });
            return;
        }

        // Business Hours & Past Time Validation
        const [hours, minutes] = formData.timeSlot.split(':').map(Number);
        const bookingTime = hours * 60 + minutes;
        const openTime = 10 * 60; // 10:00 AM
        const closeTime = 22 * 60; // 10:00 PM

        if (bookingTime < openTime || bookingTime > closeTime) {
            showModal({ title: 'Closed', message: 'We are open from 10:00 AM to 10:00 PM. Please choose a time within business hours.', type: 'warning' });
            return;
        }

        if (formData.date === today) {
            const now = new Date();
            const currentMinutes = now.getHours() * 60 + now.getMinutes();
            if (bookingTime <= currentMinutes) {
                showModal({ title: 'Invalid Time', message: 'Please select a future time. We cannot book table for past time.', type: 'warning' });
                return;
            }
        }

        setLoading(true);
        try {
            await api.post('/bookings', formData);
            setSubmitted(true);
            setTimeout(() => navigate('/my-bookings'), 3000);
        } catch (error) {
            showModal({ title: 'Booking Failed', message: error.response?.data?.message || "Something went wrong while submitting your request. Please try again.", type: 'danger' });
        }
        setLoading(false);
    };

    if (submitted) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] space-y-6">
                <div className="bg-green-100 p-6 rounded-full text-green-600 animate-bounce">
                    <CheckCircle size={64} />
                </div>
                <h1 className="text-3xl font-black text-gray-900">Booking Request Sent!</h1>
                <p className="text-gray-500 text-center max-w-md">
                    Your request is now pending admin approval. You can track the status in your bookings dashboard.
                    Redirecting you now...
                </p>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto pb-20">
            <div className="mb-10 text-center">
                <h1 className="text-4xl font-black text-gray-900 tracking-tight">Advanced Booking</h1>
                <p className="text-gray-500 mt-2">Reserve your perfect spot in advance.</p>
            </div>

            <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-xl shadow-gray-100 border border-gray-100 overflow-hidden">
                <div className="p-8 space-y-8">
                    {/* Date and Time */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                <Calendar size={14} title="" /> Date
                            </label>
                            <input
                                type="date"
                                name="date"
                                value={formData.date}
                                onChange={handleChange}
                                title=""
                                min={new Date().toISOString().split('T')[0]}
                                autoComplete="off"
                                style={{ colorScheme: 'light', backgroundColor: 'rgb(249 250 251)' }}
                                className="w-full px-4 py-3 bg-gray-50 border-transparent rounded-2xl focus:bg-white focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red outline-none font-bold"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                <Clock size={14} title="" /> Time Slot
                            </label>
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                {(() => {
                                    const slots = [];
                                    const today = new Date().toISOString().split('T')[0];
                                    const isToday = formData.date === today;
                                    const now = new Date();
                                    const currentMinutes = now.getHours() * 60 + now.getMinutes();

                                    for (let hour = 10; hour <= 22; hour++) {
                                        for (let min = 0; min < 60; min += 30) {
                                            // 10:00 PM is the last slot (maybe just up to 9:30 for seating?) - let's allow 10:00 as last seating
                                            if (hour === 22 && min > 0) continue;

                                            const timeString = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
                                            const displayTime = new Date(`2000-01-01T${timeString}`).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                                            const slotMinutes = hour * 60 + min;

                                            // Disable if today and time passed (plus buffer of 30 mins)
                                            const isDisabled = isToday && (slotMinutes - 30 < currentMinutes);
                                            const isSelected = formData.timeSlot === timeString;

                                            slots.push(
                                                <button
                                                    key={timeString}
                                                    type="button"
                                                    disabled={isDisabled || !formData.date}
                                                    onClick={() => setFormData({ ...formData, timeSlot: timeString })}
                                                    className={`px-2 py-2 rounded-xl text-xs font-bold border transition-all ${isSelected
                                                            ? 'bg-brand-red text-white border-brand-red shadow-lg shadow-brand-red/30'
                                                            : isDisabled
                                                                ? 'bg-gray-100 text-gray-300 border-gray-100 cursor-not-allowed'
                                                                : 'bg-white text-gray-600 border-gray-200 hover:border-brand-red hover:text-brand-red'
                                                        }`}
                                                >
                                                    {displayTime}
                                                </button>
                                            );
                                        }
                                    }
                                    return slots;
                                })()}
                            </div>
                            {!formData.date && (
                                <p className="text-[10px] text-brand-orange font-bold mt-2 animate-pulse">
                                    Please select a date first to see available slots
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Guests and Table */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                <Users size={14} /> Number of Guests
                            </label>
                            <input
                                type="number"
                                name="guests"
                                min="1"
                                required
                                value={formData.guests}
                                onChange={handleChange}
                                className="w-full px-4 py-3 bg-gray-50 border-transparent rounded-2xl focus:bg-white focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red outline-none transition-all font-bold"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                <ShoppingBag size={14} /> Preferred Table (Optional)
                            </label>
                            <select
                                name="tableId"
                                value={formData.isCustomTable ? 'custom' : formData.tableId}
                                onChange={handleChange}
                                className="w-full px-4 py-3 bg-gray-50 border-transparent rounded-2xl focus:bg-white focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red outline-none transition-all font-bold appearance-none text-sm"
                            >
                                <option value="">Any Table</option>
                                <option value="custom">Custom Arrangement (Admin to assign)</option>
                                {tables.map(table => (
                                    <option key={table._id} value={table._id}>
                                        Table {table.tableNo} ({table.capacity} Seats)
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Special Requests */}
                    <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            <MessageSquare size={14} /> Special Requests
                        </label>
                        <textarea
                            name="specialRequests"
                            value={formData.specialRequests}
                            onChange={handleChange}
                            placeholder="Anniversaries, birthdays, allergies, or specific seating preferences..."
                            rows="3"
                            className="w-full px-4 py-3 bg-gray-50 border-transparent rounded-2xl focus:bg-white focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red outline-none transition-all font-bold text-sm resize-none"
                        ></textarea>
                    </div>
                </div>

                <div className="p-8 bg-gray-50">
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-brand-red text-white rounded-2xl font-black text-lg shadow-xl shadow-brand-red/30 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-3"
                    >
                        {loading ? (
                            <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            <>Submit Booking Request</>
                        )}
                    </button>
                    <p className="text-center text-[10px] uppercase font-black text-gray-400 tracking-widest mt-6">
                        All advanced bookings are subject to manual approval
                    </p>
                </div>
            </form>
        </div>
    );
};

export default AdvancedBooking;
