import { useState, useEffect, useContext } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import AuthContext from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import toast from 'react-hot-toast';
import { User, Shield, Mail, UserPlus, ChefHat, Users as UsersIcon, Trash2 } from 'lucide-react';

const AdminUsers = () => {
    const [users, setUsers] = useState([]);
    const { user } = useContext(AuthContext);
    const { showModal, showConfirm } = useNotification();
    const [searchParams, setSearchParams] = useSearchParams();
    const roleFilter = searchParams.get('role');
    const [keyword, setKeyword] = useState('');
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);

    // Create staff account state
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [newStaff, setNewStaff] = useState({
        name: '',
        email: '',
        password: '',
        role: 'staff'
    });
    const [createError, setCreateError] = useState('');
    const [createSuccess, setCreateSuccess] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        fetchUsers();
    }, [user, roleFilter, page, keyword]);

    const handleSearch = (e) => {
        setKeyword(e.target.value);
        setPage(1); // Reset to first page on search
    };

    const fetchUsers = async () => {
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axios.get(`http://localhost:5000/api/users?page=${page}&keyword=${keyword}${roleFilter ? `&role=${roleFilter}` : ''}`, config);
            setUsers(data.users);
            setPages(data.pages);
            setTotal(data.total);
        } catch (error) {
            console.error('Error fetching users:', error);
        }
    };

    const handleCreateStaff = async (e) => {
        e.preventDefault();
        setCreateError('');
        setCreateSuccess('');

        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${user.token}`,
                },
            };
            await axios.post('http://localhost:5000/api/users/register', newStaff, config);
            toast.success(`${newStaff.role.charAt(0).toUpperCase() + newStaff.role.slice(1)} account created successfully!`);
            setNewStaff({ name: '', email: '', password: '', role: 'staff' });
            fetchUsers();
            setShowCreateForm(false);
        } catch (error) {
            setCreateError(error.response?.data?.message || 'Failed to create account');
        }
    };

    const handleDelete = (id, name) => {
        showConfirm({
            title: 'Delete User',
            message: `Are you sure you want to delete ${name}? This action cannot be undone.`,
            type: 'danger',
            confirmLabel: 'Delete Now',
            onConfirm: async () => {
                setIsDeleting(true);
                try {
                    const config = {
                        headers: {
                            Authorization: `Bearer ${user.token}`,
                        },
                    };
                    await axios.delete(`http://localhost:5000/api/users/${id}`, config);
                    fetchUsers();
                    toast.success('User deleted successfully');
                } catch (error) {
                    showModal({
                        title: 'Delete Failed',
                        message: error.response?.data?.message || 'Failed to delete user',
                        type: 'danger'
                    });
                } finally {
                    setIsDeleting(false);
                }
            }
        });
    };

    const getRoleIcon = (role) => {
        switch (role) {
            case 'admin': return <Shield size={16} />;
            case 'kitchen': return <ChefHat size={16} />;
            case 'staff': return <UsersIcon size={16} />;
            default: return <User size={16} />;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                        {roleFilter ? `${roleFilter.charAt(0).toUpperCase() + roleFilter.slice(1)} Management` : 'User Management'}
                    </h2>
                    <p className="text-gray-500 mt-1">View and manage registered users{roleFilter ? ` with role ${roleFilter}` : ''}.</p>
                </div>
                <div className="flex gap-3 items-center">
                    <div className="relative group">
                        <input
                            type="text"
                            placeholder="Search staff..."
                            value={keyword}
                            onChange={handleSearch}
                            className="pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-red/50 transition-all w-64 group-hover:border-gray-300"
                        />
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-brand-red transition-colors" size={20} />
                    </div>
                    {user?.role === 'admin' && (
                        <button
                            onClick={() => setShowCreateForm(!showCreateForm)}
                            className="bg-brand-red text-white px-6 py-3 rounded-xl font-bold hover:bg-red-600 transition-all flex items-center gap-2 shadow-lg shadow-red-200 shrink-0"
                        >
                            <UserPlus size={20} />
                            Create Staff Account
                        </button>
                    )}
                </div>
            </div>

            {/* Create Staff Form */}
            {showCreateForm && (
                <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-2xl p-6 border-2 border-brand-red/20 shadow-xl">
                    <h3 className="text-xl font-black text-gray-900 mb-4 flex items-center gap-2">
                        <UserPlus size={24} className="text-brand-red" />
                        Create New Staff Account
                    </h3>

                    {createError && (
                        <div className="mb-4 p-4 bg-red-100 border-l-4 border-red-500 text-red-700 text-sm rounded-r">
                            {createError}
                        </div>
                    )}

                    {createSuccess && (
                        <div className="mb-4 p-4 bg-green-100 border-l-4 border-green-500 text-green-700 text-sm rounded-r">
                            {createSuccess}
                        </div>
                    )}

                    <form onSubmit={handleCreateStaff} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-gray-700 text-sm font-bold mb-2">Full Name</label>
                            <input
                                type="text"
                                value={newStaff.name}
                                onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-red/50 transition-all"
                                placeholder="John Doe"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-gray-700 text-sm font-bold mb-2">Email Address</label>
                            <input
                                type="email"
                                value={newStaff.email}
                                onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-red/50 transition-all"
                                placeholder="name@restaurant.com"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-gray-700 text-sm font-bold mb-2">Password</label>
                            <input
                                type="password"
                                value={newStaff.password}
                                onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-red/50 transition-all"
                                placeholder="••••••••"
                                required
                                minLength={6}
                            />
                        </div>

                        <div>
                            <label className="block text-gray-700 text-sm font-bold mb-2">Role</label>
                            <select
                                value={newStaff.role}
                                onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-red/50 transition-all bg-white"
                                required
                            >
                                <option value="staff">Staff (Delivery)</option>
                                <option value="kitchen">Kitchen (Cooking)</option>
                                <option value="admin">Admin (Management)</option>
                            </select>
                        </div>

                        <div className="md:col-span-2 flex gap-3">
                            <button
                                type="submit"
                                className="flex-1 bg-brand-red text-white py-3 rounded-xl font-bold hover:bg-red-600 transition-all shadow-lg"
                            >
                                Create Account
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowCreateForm(false);
                                    setCreateError('');
                                    setCreateSuccess('');
                                    setNewStaff({ name: '', email: '', password: '', role: 'staff' });
                                }}
                                className="px-6 py-3 rounded-xl font-bold border-2 border-gray-300 text-gray-700 hover:bg-gray-50 transition-all"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                            <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">User</th>
                            <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Email</th>
                            <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Role</th>
                            <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Joined</th>
                            <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {users.map((u) => (
                            <tr key={u._id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex items-center space-x-3">
                                        <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 font-bold">
                                            {u.name.charAt(0)}
                                        </div>
                                        <div className="font-semibold text-gray-900">{u.name}</div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-gray-600">
                                    <div className="flex items-center space-x-2">
                                        <Mail size={16} />
                                        <span>{u.email}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold
                                        ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                                            u.role === 'kitchen' ? 'bg-orange-100 text-orange-700' :
                                                u.role === 'staff' ? 'bg-blue-100 text-blue-700' :
                                                    'bg-gray-100 text-gray-700'
                                        }`}>
                                        {getRoleIcon(u.role)}
                                        {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-gray-500 text-sm">
                                    {new Date(u.createdAt).toLocaleDateString()}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    {u.role !== 'user' && u._id !== user._id && (
                                        <button
                                            onClick={() => handleDelete(u._id, u.name)}
                                            className="text-gray-400 hover:text-red-600 transition-colors p-2 hover:bg-red-50 rounded-lg"
                                            title="Delete User"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Pagination */}
                {pages > 1 && (
                    <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex items-center justify-between">
                        <div className="text-sm text-gray-500">
                            Showing page <span className="font-bold text-gray-900">{page}</span> of <span className="font-bold text-gray-900">{pages}</span> ({total} total)
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                                disabled={page === 1}
                                className={`px-4 py-2 rounded-lg font-bold border ${page === 1 ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => setPage(prev => Math.min(prev + 1, pages))}
                                disabled={page === pages}
                                className={`px-4 py-2 rounded-lg font-bold border ${page === pages ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminUsers;
