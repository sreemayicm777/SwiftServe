import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import POS from './pages/POS';
import Orders from './pages/Orders';
import Menu from './pages/Menu';
import AdminUsers from './pages/AdminUsers';
import AdminFloors from './pages/AdminFloors';
import MyOrders from './pages/MyOrders';
import TableSelection from './pages/TableSelection';
import Kitchen from './pages/Kitchen';
import Deliveries from './pages/Deliveries';
import DeliveryHistory from './pages/DeliveryHistory';
import AdvancedBooking from './pages/AdvancedBooking';
import MyBookings from './pages/MyBookings';
import AdminBookings from './pages/AdminBookings';
import Chat from './pages/Chat';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import { useContext } from 'react';
import AuthContext from './context/AuthContext';

import { NotificationProvider } from './context/NotificationContext';

const DashboardRedirect = () => {
  const { user } = useContext(AuthContext);
  if (user?.role === 'user') return <Navigate to="/tables" replace />;
  if (user?.role === 'kitchen') return <Navigate to="/kitchen" replace />;
  if (user?.role === 'staff') return <Navigate to="/deliveries" replace />;
  return <Navigate to="/dashboard" replace />;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
              <Route path="/" element={<DashboardRedirect />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/pos" element={<POS />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/kitchen" element={<Kitchen />} />
              <Route path="/deliveries" element={<Deliveries />} />
              <Route path="/delivery-history" element={<DeliveryHistory />} />
              <Route path="/my-orders" element={<MyOrders />} />
              <Route path="/menu" element={<Menu />} />
              <Route path="/tables" element={<TableSelection />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/floors" element={<AdminFloors />} />
              <Route path="/admin/bookings" element={<AdminBookings />} />
              <Route path="/book" element={<AdvancedBooking />} />
              <Route path="/my-bookings" element={<MyBookings />} />
              <Route path="/chat" element={<Chat />} />
            </Route>
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
