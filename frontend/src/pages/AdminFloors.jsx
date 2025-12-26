import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';
import { Plus, Trash2, Layers, Grid, User, ChevronDown, ChevronRight } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import toast from 'react-hot-toast';

const AdminFloors = () => {
    const { user } = useContext(AuthContext);
    const { showModal, showConfirm } = useNotification();
    const [floors, setFloors] = useState([]);
    const [tables, setTables] = useState([]);
    const [newFloorName, setNewFloorName] = useState('');
    const [newTable, setNewTable] = useState({ tableNo: '', capacity: 4, floor: '' });
    const [expandedFloors, setExpandedFloors] = useState({});

    const toggleFloor = (floorId) => {
        setExpandedFloors(prev => ({
            ...prev,
            [floorId]: prev[floorId] === undefined ? false : !prev[floorId]
        }));
    };

    const fetchFloors = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.get('http://localhost:5000/api/floors', config);
            setFloors(data);
            // Removed auto-selection of first floor to show placeholder by default

        } catch (error) { console.error(error); }
    };

    const fetchTables = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.get('http://localhost:5000/api/tables', config);
            setTables(data);
        } catch (error) { console.error(error); }
    };

    useEffect(() => {
        if (user) {
            fetchFloors();
            fetchTables();
        }
    }, [user]);

    const handleCreateFloor = async (e) => {
        e.preventDefault();

        // Duplicate Check
        if (floors.some(f => f.name.toLowerCase() === newFloorName.trim().toLowerCase())) {
            showModal({ title: 'Duplicate Floor', message: 'A floor with this name already exists.', type: 'warning' });
            return;
        }

        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            await axios.post('http://localhost:5000/api/floors', { name: newFloorName }, config);
            setNewFloorName('');
            fetchFloors();
            toast.success('Floor created');
        } catch (error) {
            showModal({ title: 'Error', message: error.response?.data?.message || 'Error creating floor', type: 'danger' });
        }
    };

    const handleDeleteFloor = async (id) => {
        showConfirm({
            title: 'Delete Floor',
            message: 'Are you sure you want to delete this floor? All tables on this floor will be affected.',
            type: 'danger',
            confirmLabel: 'Delete Now',
            onConfirm: async () => {
                try {
                    const config = { headers: { Authorization: `Bearer ${user.token}` } };
                    await axios.delete(`http://localhost:5000/api/floors/${id}`, config);
                    // Immediate local update for snappy feel
                    setFloors(prev => prev.filter(f => f._id !== id));
                    setTables(prev => prev.filter(t => t.floor?._id !== id && t.floor !== id));

                    fetchFloors(); // Sync source of truth
                    fetchTables(); // Sync source of truth
                } catch (error) {
                    showModal({ title: 'Delete Failed', message: 'Could not delete the floor. Please try again.', type: 'danger' });
                }
            }
        });
    };

    const generateTableNo = (floorId) => {
        const floor = floors.find(f => f._id === floorId);
        if (!floor) return '';

        // Generate abbreviation prefix
        // e.g. "Floor 1" -> "F1", "Ground Floor" -> "GF", "Terrace" -> "T"
        const prefix = floor.name
            .trim()
            .split(/\s+/)
            .map(word => {
                // If it's a number, keep it entirely (e.g., "1" in "Floor 1")
                if (!isNaN(word)) return word;
                // Otherwise take first letter
                return word.charAt(0).toUpperCase();
            })
            .join('');

        const floorTables = tables.filter(t => t.floor?._id === floorId || t.floor === floorId);

        // Find existing numbers to fill gaps
        const existingNumbers = new Set();
        const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`^${escapedPrefix}Table(\\d+)$`, 'i');

        floorTables.forEach(t => {
            const match = t.tableNo.match(regex);
            if (match) {
                existingNumbers.add(parseInt(match[1], 10));
            }
        });

        let nextNum = 1;
        while (existingNumbers.has(nextNum)) {
            nextNum++;
        }

        return `${prefix}Table${nextNum}`;
    };

    const handleCreateTable = async (e) => {
        e.preventDefault();
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            await axios.post('http://localhost:5000/api/tables', newTable, config);

            // Reset form completely
            setNewTable({ tableNo: '', capacity: 4, floor: '' });

            fetchTables();
            toast.success('Table added');
        } catch (error) {
            showModal({ title: 'Error', message: error.response?.data?.message || 'Error creating table', type: 'danger' });
        }
    };

    const handleDeleteTable = async (id) => {
        showConfirm({
            title: 'Delete Table',
            message: 'Are you sure you want to remove this table?',
            type: 'danger',
            confirmLabel: 'Delete Now',
            onConfirm: async () => {
                try {
                    const config = { headers: { Authorization: `Bearer ${user.token}` } };
                    await axios.delete(`http://localhost:5000/api/tables/${id}`, config);
                    fetchTables();
                    toast.success('Table deleted');
                } catch (error) {
                    showModal({ title: 'Delete Failed', message: 'Could not delete the table.', type: 'danger' });
                }
            }
        });
    };


    const [selectedTables, setSelectedTables] = useState([]);

    const handleSelectTable = (id) => {
        setSelectedTables(prev =>
            prev.includes(id) ? prev.filter(tid => tid !== id) : [...prev, id]
        );
    };

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedTables(tables.map(t => t._id));
        } else {
            setSelectedTables([]);
        }
    };

    const handleBulkDelete = async () => {
        showConfirm({
            title: 'Bulk Delete Tables',
            message: `Are you sure you want to delete ${selectedTables.length} tables? This action cannot be undone.`,
            type: 'danger',
            confirmLabel: 'Delete All',
            onConfirm: async () => {
                try {
                    const config = { headers: { Authorization: `Bearer ${user.token}` } };
                    await Promise.all(selectedTables.map(id =>
                        axios.delete(`http://localhost:5000/api/tables/${id}`, config)
                    ));
                    fetchTables();
                    setSelectedTables([]);
                    toast.success('Selected tables deleted');
                } catch (error) {
                    showModal({ title: 'Bulk Delete Failed', message: 'Some tables could not be deleted.', type: 'danger' });
                }
            }
        });
    };

    return (
        <div className="space-y-8">
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Floors & Tables Management</h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Floors Section */}
                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                    <div className="flex items-center space-x-3 mb-6">
                        <Layers className="text-brand-red" />
                        <h3 className="text-xl font-bold text-gray-800">Floors</h3>
                    </div>

                    <form onSubmit={handleCreateFloor} className="flex gap-3 mb-6">
                        <input
                            type="text"
                            placeholder="Floor Name (e.g. Ground Floor)"
                            className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-red focus:outline-none"
                            value={newFloorName}
                            onChange={(e) => setNewFloorName(e.target.value)}
                            required
                        />
                        <button type="submit" className="bg-brand-red text-white p-3 rounded-xl hover:bg-red-600 transition-colors">
                            <Plus size={20} />
                        </button>
                    </form>

                    <div className="space-y-3">
                        {floors.map(floor => (
                            <div key={floor._id} className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                                <span className="font-semibold text-gray-700">{floor.name}</span>
                                <button onClick={() => handleDeleteFloor(floor._id)} className="text-red-500 hover:text-red-700 p-2">
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        ))}
                        {floors.length === 0 && <p className="text-center text-gray-400 py-4">No floors added yet.</p>}
                    </div>
                </div>

                {/* Tables Section */}
                <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center space-x-3">
                            <Grid className="text-brand-orange" />
                            <h3 className="text-xl font-bold text-gray-800">Tables</h3>
                        </div>
                        {selectedTables.length > 0 && (
                            <button
                                onClick={handleBulkDelete}
                                className="text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-lg text-sm font-bold flex items-center gap-1 transition-colors"
                            >
                                <Trash2 size={14} />
                                Delete ({selectedTables.length})
                            </button>
                        )}
                    </div>

                    <form onSubmit={handleCreateTable} className="space-y-4 mb-6">
                        <div className="grid grid-cols-2 gap-4">
                            <input
                                type="text"
                                placeholder="Table No (Auto-generated)"
                                className="bg-gray-100 border border-gray-200 rounded-xl px-4 py-2 text-gray-500 cursor-not-allowed focus:outline-none"
                                value={newTable.tableNo}
                                readOnly
                            />
                            <input
                                type="number"
                                placeholder="Capacity"
                                className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-red focus:outline-none"
                                value={newTable.capacity}
                                onChange={(e) => setNewTable({ ...newTable, capacity: Number(e.target.value) })}
                                required
                            />
                        </div>
                        <div className="flex gap-3">
                            <select
                                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-red focus:outline-none"
                                value={newTable.floor}
                                onChange={(e) => {
                                    const floorId = e.target.value;
                                    const autoTableNo = generateTableNo(floorId);
                                    setNewTable({ ...newTable, floor: floorId, tableNo: autoTableNo });
                                }}
                                required
                            >
                                <option value="" disabled>Select Floor</option>
                                {floors.map(f => (
                                    <option key={f._id} value={f._id}>{f.name}</option>
                                ))}
                            </select>
                            <button type="submit" className="bg-brand-orange text-white px-6 py-2 rounded-xl hover:bg-orange-600 transition-colors font-bold">
                                Add
                            </button>
                        </div>
                    </form>

                    {tables.length > 0 && (
                        <div className="flex items-center gap-3 mb-3 px-4 py-2 bg-gray-50/50 rounded-lg">
                            <input
                                type="checkbox"
                                checked={selectedTables.length === tables.length && tables.length > 0}
                                onChange={handleSelectAll}
                                className="w-4 h-4 text-brand-red rounded border-gray-300 focus:ring-brand-red"
                            />
                            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Select All</span>
                        </div>
                    )}

                    <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                        {floors.map(floor => {
                            const floorTables = tables.filter(t => t.floor?._id === floor._id);
                            if (floorTables.length === 0) return null;
                            const isExpanded = expandedFloors[floor._id] !== false; // Default expanded

                            return (
                                <div key={floor._id} className="mb-4 last:mb-0">
                                    <div
                                        className="sticky top-0 bg-white/95 backdrop-blur-sm z-10 py-2 mb-2 border-b border-gray-100 flex items-center gap-2 cursor-pointer hover:bg-gray-50 transition-colors rounded-lg px-2"
                                        onClick={() => toggleFloor(floor._id)}
                                    >
                                        {isExpanded ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                                        <Layers size={14} className="text-gray-400" />
                                        <h4 className="font-bold text-gray-700 text-sm uppercase tracking-wider flex-1">{floor.name}</h4>
                                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium">
                                            {floorTables.length}
                                        </span>
                                    </div>
                                    {isExpanded && (
                                        <div className="space-y-3">
                                            {floorTables.map(table => (
                                                <div key={table._id} className={`flex justify-between items-center p-4 rounded-xl border transition-all ${selectedTables.includes(table._id) ? 'bg-red-50 border-red-200 shadow-sm' : 'bg-gray-50 border-gray-100'}`}>
                                                    <div className="flex items-center space-x-4">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedTables.includes(table._id)}
                                                            onChange={() => handleSelectTable(table._id)}
                                                            className="w-4 h-4 text-brand-red rounded border-gray-300 focus:ring-brand-red"
                                                        />
                                                        <div className="font-bold text-gray-800 bg-white px-3 py-1 rounded-lg border border-gray-200">
                                                            {table.tableNo}
                                                        </div>
                                                        {/* Floor name removed from here since it's in the header now, but keeping for robustness or replacing with something else?
                                                    Actually, removing it makes it cleaner since it is grouped.
                                                    Let's keep capacity and status.
                                                */}
                                                        <div className="text-sm text-gray-500 flex items-center gap-1">
                                                            <User size={14} />
                                                            <span>{table.capacity}</span>
                                                        </div>
                                                        <div className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase
                                                        ${table.status === 'available' ? 'bg-green-100 text-green-700' :
                                                                table.status === 'occupied' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                                            {table.status}
                                                        </div>
                                                    </div>
                                                    <button onClick={() => handleDeleteTable(table._id)} className="text-red-400 hover:text-red-600 p-2">
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                        {/* Handle tables with no floor assigned or invalid floor references */}
                        {tables.filter(t => !t.floor || !floors.find(f => f._id === t.floor._id)).length > 0 && (
                            <div className="mb-4">
                                {(() => {
                                    const unassignedKey = 'unassigned';
                                    const isUnassignedExpanded = expandedFloors[unassignedKey] !== false;
                                    const unassignedTables = tables.filter(t => !t.floor || !floors.find(f => f._id === t.floor._id));

                                    return (
                                        <>
                                            <div
                                                className="sticky top-0 bg-white/95 backdrop-blur-sm z-10 py-2 mb-2 border-b border-gray-100 flex items-center gap-2 cursor-pointer hover:bg-gray-50 transition-colors rounded-lg px-2"
                                                onClick={() => toggleFloor(unassignedKey)}
                                            >
                                                {isUnassignedExpanded ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                                                <Layers size={14} className="text-gray-400" />
                                                <h4 className="font-bold text-gray-500 text-sm uppercase tracking-wider flex-1">Unassigned / Other</h4>
                                                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium">
                                                    {unassignedTables.length}
                                                </span>
                                            </div>
                                            {isUnassignedExpanded && (
                                                <div className="space-y-3">
                                                    {unassignedTables.map(table => (
                                                        <div key={table._id} className={`flex justify-between items-center p-4 rounded-xl border transition-all ${selectedTables.includes(table._id) ? 'bg-red-50 border-red-200 shadow-sm' : 'bg-gray-50 border-gray-100'}`}>
                                                            <div className="flex items-center space-x-4">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selectedTables.includes(table._id)}
                                                                    onChange={() => handleSelectTable(table._id)}
                                                                    className="w-4 h-4 text-brand-red rounded border-gray-300 focus:ring-brand-red"
                                                                />
                                                                <div className="font-bold text-gray-800 bg-white px-3 py-1 rounded-lg border border-gray-200">
                                                                    {table.tableNo}
                                                                </div>
                                                                <div className="text-sm text-gray-500 flex items-center gap-1">
                                                                    <User size={14} />
                                                                    <span>{table.capacity}</span>
                                                                </div>
                                                                <div className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase
                                                                ${table.status === 'available' ? 'bg-green-100 text-green-700' :
                                                                        table.status === 'occupied' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                                                    {table.status}
                                                                </div>
                                                            </div>
                                                            <button onClick={() => handleDeleteTable(table._id)} className="text-red-400 hover:text-red-600 p-2">
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </>
                                    );
                                })()}
                            </div>
                        )}
                        {tables.length === 0 && <p className="text-center text-gray-400 py-4">No tables added yet.</p>}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminFloors;
