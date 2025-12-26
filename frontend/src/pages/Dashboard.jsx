import { useState, useEffect } from 'react';
import api from '../api/axios';
import { DollarSign, ShoppingBag, Package } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
    const [orders, setOrders] = useState([]);
    const [stats, setStats] = useState({
        totalSales: 0,
        totalOrders: 0,
        pendingOrders: 0
    });

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const { data } = await api.get('/orders?limit=1000');
                const ordersData = data.orders || data;
                setOrders(ordersData);
                calculateStats(ordersData);
            } catch (error) {
                console.error('Error dashboard data:', error);
            }
        };
        fetchOrders();
    }, []);

    const calculateStats = (data) => {
        if (!Array.isArray(data)) return;
        const totalSales = data.reduce((acc, order) => acc += order.totalPrice, 0);
        const pending = data.filter(o => o.status === 'Pending').length;
        setStats({
            totalSales,
            totalOrders: data.length,
            pendingOrders: pending
        });
    };

    // Prepare chart data (Sales by Date)
    const chartData = orders.reduce((acc, order) => {
        const date = new Date(order.createdAt).toLocaleDateString();
        const found = acc.find(x => x.name === date);
        if (found) {
            found.sales += order.totalPrice;
        } else {
            acc.push({ name: date, sales: order.totalPrice });
        }
        return acc;
    }, []);

    return (
        <div>
            <h1 className="text-3xl font-bold mb-6 text-gray-800">Dashboard</h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white p-6 rounded-lg shadow flex items-center space-x-4">
                    <div className="p-3 bg-blue-100 text-blue-600 rounded-full">
                        <DollarSign size={24} />
                    </div>
                    <div>
                        <p className="text-gray-500 text-sm">Total Sales</p>
                        <h3 className="text-2xl font-bold text-gray-800">₹{stats.totalSales.toFixed(2)}</h3>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow flex items-center space-x-4">
                    <div className="p-3 bg-green-100 text-green-600 rounded-full">
                        <ShoppingBag size={24} />
                    </div>
                    <div>
                        <p className="text-gray-500 text-sm">Total Orders</p>
                        <h3 className="text-2xl font-bold text-gray-800">{stats.totalOrders}</h3>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow flex items-center space-x-4">
                    <div className="p-3 bg-yellow-100 text-yellow-600 rounded-full">
                        <Package size={24} />
                    </div>
                    <div>
                        <p className="text-gray-500 text-sm">Pending Orders</p>
                        <h3 className="text-2xl font-bold text-gray-800">{stats.pendingOrders}</h3>
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow h-96">
                <h2 className="text-xl font-bold mb-4">Sales Overview</h2>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Area type="monotone" dataKey="sales" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.2} />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default Dashboard;
