import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Users } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const TableSelection = () => {
    const { showModal, socket } = useNotification();
    const navigate = useNavigate();
    const [floors, setFloors] = useState([]);
    const [tables, setTables] = useState([]);
    const [selectedFloor, setSelectedFloor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [hasActiveSession, setHasActiveSession] = useState(false);

    useEffect(() => {
        fetchData();

        if (socket) {
            socket.on('table_updated', (updatedTable) => {
                setTables(prev => prev.map(t => t._id === updatedTable._id ? updatedTable : t));
            });

            socket.on('table_created', (newTable) => {
                setTables(prev => [...prev, newTable]);
            });

            socket.on('table_deleted', (tableId) => {
                setTables(prev => prev.filter(t => t._id !== tableId));
            });
        }

        return () => {
            if (socket) {
                socket.off('table_updated');
                socket.off('table_created');
                socket.off('table_deleted');
            }
        };
    }, [socket]);

    const fetchData = async () => {
        try {
            const [floorRes, tableRes, bookingRes] = await Promise.all([
                api.get('/floors'),
                api.get('/tables'),
                api.get('/bookings/my?limit=100')
            ]);

            // Check for active session
            const current = bookingRes.data.bookings.find(b =>
                b.status === 'Confirmed' &&
                b.isActivated &&
                ['Walk-in', 'Dinner', 'Lunch'].some(slot => String(b.timeSlot).includes(slot))
            );
            if (current) setHasActiveSession(true);

            setFloors(floorRes.data);
            setTables(tableRes.data);
            if (floorRes.data.length > 0) {
                setSelectedFloor(prev => prev || floorRes.data[0]._id);
            }
        } catch (error) {
            console.error("Error fetching data:", error);
            showModal({ title: 'Connection Error', message: 'Failed to fetch table layout. Please try refreshing.', type: 'danger' });
        } finally {
            setLoading(false);
        }
    };

    const getTablesByFloor = (floorId) => {
        return tables.filter(t => {
            const tFloorId = t.floor?._id || t.floor;
            return tFloorId === floorId;
        });
    };

    const handleSelectTable = async (tableId) => {
        try {
            const { data } = await api.post('/tables/book', { tableId });
            localStorage.setItem('selectedTable', JSON.stringify(data));
            navigate('/menu');
        } catch (error) {
            const message = error.response?.data?.message || "Failed to book table. It might have been taken by someone else.";
            showModal({ title: 'Booking Failed', message, type: 'danger' });
            // Data will be updated via socket, but we can refetch as fallback
            fetchData();
        }
    };

    return (
        <div className="container mx-auto p-6">
            <h1 className="text-3xl font-bold mb-8 text-gray-800">Book a Table</h1>

            {/* Floor Tabs */}
            <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
                {floors.map(floor => (
                    <button
                        key={floor._id}
                        onClick={() => setSelectedFloor(floor._id)}
                        className={`px-6 py-3 rounded-full font-medium transition-colors whitespace-nowrap ${selectedFloor === floor._id
                            ? 'bg-orange-600 text-white shadow-lg'
                            : 'bg-white text-gray-600 hover:bg-gray-100 border'
                            }`}
                    >
                        {floor.name}
                    </button>
                ))}
            </div>

            {/* Tables Grid or Block Message */}
            {hasActiveSession ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl shadow-sm border border-gray-100">
                    <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mb-6">
                        <Users size={40} className="text-brand-red" />
                    </div>
                    <h2 className="text-2xl font-black text-gray-800 mb-2">Dining in Progress</h2>
                    <p className="text-gray-500 max-w-md text-center mb-8">
                        You currently have an active dining session. Please finish your meal and complete your session to view other available tables.
                    </p>
                    <button
                        onClick={() => navigate('/menu')}
                        className="bg-brand-red text-white px-8 py-3 rounded-xl font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-200"
                    >
                        Go to Menu
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {selectedFloor && getTablesByFloor(selectedFloor).length > 0 ? (
                        getTablesByFloor(selectedFloor).map(table => (
                            <div
                                key={table._id}
                                onClick={() => table.status === 'available' && handleSelectTable(table._id)}
                                className={`relative p-6 rounded-xl border-2 transition-all ${table.status === 'available'
                                    ? 'border-green-100 bg-green-50 hover:border-green-500 cursor-pointer hover:shadow-md'
                                    : 'border-gray-200 bg-gray-50 opacity-75 cursor-not-allowed'
                                    }`}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <span className={`text-2xl font-bold ${table.status === 'available' ? 'text-green-700' : 'text-gray-500'
                                        }`}>
                                        {table.tableNo}
                                    </span>
                                    <span className={`px-2 py-1 rounded text-xs font-semibold uppercase ${table.status === 'available'
                                        ? 'bg-green-200 text-green-800'
                                        : 'bg-red-200 text-red-800'
                                        }`}>
                                        {table.status}
                                    </span>
                                </div>

                                <div className="flex items-center text-gray-600">
                                    <Users size={18} className="mr-2" />
                                    <span>{table.capacity} Seats</span>
                                </div>

                                {table.status === 'available' && (
                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 bg-green-600/10 transition-opacity rounded-xl">
                                        <span className="bg-white text-green-700 px-4 py-2 rounded-full font-bold shadow-sm">
                                            Select Table
                                        </span>
                                    </div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full text-center py-10 text-gray-500">
                            No tables found on this floor.
                        </div>
                    )}
                </div>
            )}

        </div>
    );
};

export default TableSelection;
