# 🍽️ SwiftServe - Restaurant POS System

A modern, full-featured Restaurant Point of Sale (POS) system built with the MERN stack (MongoDB, Express.js, React, Node.js). SwiftServe provides comprehensive restaurant management capabilities including order processing, table reservations, real-time notifications, staff management, and customer reviews.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-ISC-green.svg)

## ✨ Features

### 🔐 Authentication & Authorization
- **Multi-Role System**: Admin, Kitchen Staff, Service Staff, and Customers
- **JWT-based Authentication**: Secure token-based authentication
- **Role-based Access Control**: Different permissions for different user roles
- **Protected Routes**: Frontend and backend route protection

### 📋 Order Management
- **Real-time Order Processing**: Live order updates across all dashboards
- **Order Status Tracking**: Pending → Preparing → Ready → Completed
- **Smart Staff Assignment**: Automatic random assignment of available staff to orders
- **Order History**: Complete order tracking for customers
- **Order Cancellation**: Cancel orders with automatic notifications

### 🍕 Menu Management
- **Product CRUD Operations**: Full create, read, update, delete for menu items
- **Category Management**: Organize dishes by categories
- **Stock Management**: Track item availability
- **Image Upload**: Support for dish images
- **Rating-Based Sorting**: Top-rated dishes appear first
- **Price Management**: Dynamic pricing control

### ⭐ Review & Rating System
- **5-Star Rating System**: Customer ratings for dishes
- **Verified Reviews**: Only customers who ordered can review
- **Review Restrictions**: Reviews only after order completion
- **Average Rating Calculation**: Automatic rating aggregation
- **Review Display**: View all reviews in a premium modal
- **One Review Per Product**: Prevent duplicate reviews

### 🪑 Table & Reservation Management
- **Floor Management**: Multiple floors with custom layouts
- **Table Management**: Add, edit, delete tables
- **Table Booking**: Customer reservation system
- **Booking Status Tracking**: Pending → Confirmed → Active → Completed
- **Custom Table Requests**: Handle special seating requirements
- **Real-time Availability**: Live table status updates

### 💬 Live Chat System
- **Order-based Chat**: Communication about specific orders
- **Menu Inquiry Chat**: Questions about menu items
- **General Support Chat**: Customer support conversations
- **Staff Assignment**: Automatic assignment to available staff
- **Typing Indicators**: Real-time typing status
- **Unread Message Count**: Track unread conversations
- **Chat History**: Complete conversation logs

### 🔔 Real-time Notifications
- **Socket.io Integration**: Instant real-time updates
- **Role-specific Notifications**: Targeted alerts for different users
- **Order Updates**: Status changes, assignments, completions
- **Booking Alerts**: Reservation requests and confirmations
- **Kitchen Notifications**: New orders, cancellations
- **Staff Notifications**: Order assignments, delivery alerts
- **Chat Notifications**: New messages and chat requests
- **Toast Notifications**: Beautiful, non-intrusive alerts

### 👥 User Management
- **Admin Dashboard**: Comprehensive user management
- **User CRUD Operations**: Create, view, update, delete users
- **Role Assignment**: Assign roles to users
- **Staff Availability**: Toggle staff availability status
- **Protected Customer Accounts**: Customers cannot be deleted from admin panel
- **Self-protection**: Admins cannot delete themselves

### 📊 Dashboard & Analytics
- **Admin Dashboard**: Overview of orders, bookings, revenue
- **Kitchen Dashboard**: Active orders, preparation queue
- **Staff Dashboard**: Assigned orders, delivery status
- **Order Statistics**: Real-time order metrics
- **Booking Overview**: Reservation management

### 🎨 UI/UX Features
- **Modern Design**: Clean, professional interface
- **Responsive Layout**: Works on all device sizes
- **Custom Modals**: Premium confirmation and notification modals
- **Loading States**: Smooth loading indicators
- **Error Handling**: User-friendly error messages
- **Toast Notifications**: React Hot Toast integration
- **Icons**: Lucide React icons throughout
- **Smooth Animations**: Polished user experience

## 🛠️ Tech Stack

### Backend
- **Node.js**: Runtime environment
- **Express.js**: Web application framework
- **MongoDB**: NoSQL database
- **Mongoose**: MongoDB object modeling
- **Socket.io**: Real-time bidirectional communication
- **JWT**: JSON Web Tokens for authentication
- **bcryptjs**: Password hashing
- **Multer**: File upload handling
- **CORS**: Cross-origin resource sharing

### Frontend
- **React**: UI library
- **Vite**: Build tool and dev server
- **React Router**: Client-side routing
- **Axios**: HTTP client
- **Socket.io Client**: Real-time client
- **React Hot Toast**: Toast notifications
- **Lucide React**: Icon library
- **Tailwind CSS**: Utility-first CSS framework
- **Recharts**: Chart library for analytics

## 📁 Project Structure

```
SwiftServe/
├── backend/
│   ├── controllers/       # Request handlers
│   ├── models/           # MongoDB schemas
│   ├── routes/           # API routes
│   ├── middleware/       # Custom middleware
│   ├── uploads/          # Uploaded files
│   ├── socket.js         # Socket.io configuration
│   └── server.js         # Entry point
├── frontend/
│   ├── src/
│   │   ├── api/          # API configuration
│   │   ├── components/   # Reusable components
│   │   ├── context/      # React context providers
│   │   ├── pages/        # Page components
│   │   └── main.jsx      # Entry point
│   └── public/           # Static assets
├── .env                  # Environment variables
└── package.json          # Root dependencies
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd SwiftServe
```

2. **Install dependencies**
```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
cd ..
```

3. **Environment Setup**

Create a `.env` file in the root directory:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/restaurant_pos
JWT_SECRET=your_jwt_secret_key_here
```

4. **Start MongoDB**
```bash
# If using local MongoDB
mongod
```

5. **Run the application**
```bash
# Development mode (runs both backend and frontend)
npm run dev

# Backend only
npm run server

# Frontend only
npm run client

# Production mode
npm start
```

The application will be available at:
- Frontend: `http://localhost:5173` (Vite dev server)
- Backend: `http://localhost:5000`

## 👤 User Roles & Access

### Admin
- Full system access
- User management (create, edit, delete staff/kitchen)
- Menu management
- Order oversight
- Booking management
- Analytics dashboard

### Kitchen Staff
- View incoming orders
- Update order status (Preparing → Ready)
- View order details
- Receive real-time order notifications

### Service Staff
- View assigned orders
- Update order status (Ready → Completed)
- Manage deliveries
- Toggle availability status

### Customer (User)
- Browse menu
- Place orders
- Make reservations
- View order history
- Rate and review dishes
- Live chat support

## 🔑 Default Credentials

After seeding the database, you can use these credentials:

**Admin:**
- Email: `admin@swiftserve.com`
- Password: `admin123`

**Kitchen:**
- Email: `kitchen@swiftserve.com`
- Password: `kitchen123`

**Staff:**
- Email: `staff@swiftserve.com`
- Password: `staff123`

**Customer:**
- Email: `customer@swiftserve.com`
- Password: `customer123`

> **Note:** Change these credentials in production!

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Products
- `GET /api/products` - Get all products (with pagination, search, sorting)
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (Admin/Kitchen)
- `PUT /api/products/:id` - Update product (Admin/Kitchen)
- `DELETE /api/products/:id` - Delete product (Admin/Kitchen)
- `POST /api/products/:id/reviews` - Add review (Authenticated)

### Orders
- `GET /api/orders` - Get all orders (with pagination)
- `GET /api/orders/my-orders` - Get user's orders
- `POST /api/orders` - Create order
- `PUT /api/orders/:id` - Update order status
- `DELETE /api/orders/:id` - Cancel order

### Bookings
- `GET /api/bookings` - Get all bookings
- `GET /api/bookings/my-bookings` - Get user's bookings
- `POST /api/bookings` - Create booking
- `PUT /api/bookings/:id` - Update booking status
- `DELETE /api/bookings/:id` - Cancel booking

### Users
- `GET /api/users` - Get all users (Admin)
- `POST /api/users` - Create user (Admin)
- `PUT /api/users/:id` - Update user (Admin)
- `DELETE /api/users/:id` - Delete user (Admin, restricted)

### Categories
- `GET /api/categories` - Get all categories
- `POST /api/categories` - Create category (Admin)
- `PUT /api/categories/:id` - Update category (Admin)
- `DELETE /api/categories/:id` - Delete category (Admin)

### Tables & Floors
- `GET /api/floors` - Get all floors
- `POST /api/floors` - Create floor (Admin)
- `GET /api/tables` - Get all tables
- `POST /api/tables` - Create table (Admin)

### Chats
- `GET /api/chats` - Get user's chats
- `GET /api/chats/:id` - Get chat by ID
- `POST /api/chats` - Create chat
- `POST /api/chats/:id/messages` - Send message
- `PUT /api/chats/:id/close` - Close chat

## 🔌 Socket.io Events

### Client → Server
- `join` - Join user's private room
- `joinRole` - Join role-based room
- `join_chat` - Join specific chat room
- `leave_chat` - Leave chat room
- `typing` - Emit typing indicator
- `stop_typing` - Stop typing indicator

### Server → Client
- `new_order` - New order notification (Kitchen)
- `order_status_update` - Order status changed
- `order_ready` - Order ready for delivery (Staff)
- `order_assigned` - Order assigned to staff
- `order_updated` - Order updated (Kitchen)
- `order_cancelled` - Order cancelled
- `new_reservation` - New booking request (Admin)
- `booking_status_update` - Booking status changed
- `booking_confirmed` - Booking confirmed
- `booking_rejected` - Booking rejected
- `booking_cancelled` - Booking cancelled
- `booking_activated` - Customer checked in
- `booking_completed` - Dining completed
- `new_chat` - New chat created
- `message_received` - New message in chat
- `chat_closed` - Chat closed
- `user_typing` - User is typing
- `user_stop_typing` - User stopped typing

## 🐛 Known Issues & Solutions

### Socket.io Connection Issues
If you experience connection problems:
1. Ensure backend is running on port 5000
2. Check that `127.0.0.1` is used instead of `localhost`
3. Verify CORS settings in `backend/socket.js`
4. Clear browser cache and hard refresh

### MongoDB Connection
If MongoDB connection fails:
1. Ensure MongoDB is running
2. Check `MONGO_URI` in `.env`
3. Verify network connectivity
4. Check MongoDB logs

## 🔒 Security Features

- **Password Hashing**: bcryptjs with salt rounds
- **JWT Authentication**: Secure token-based auth
- **Protected Routes**: Middleware-based route protection
- **Role-based Access**: Granular permission control
- **Input Validation**: Server-side validation
- **CORS Configuration**: Controlled cross-origin access
- **Environment Variables**: Sensitive data protection

## 🚧 Future Enhancements

- [ ] Payment gateway integration
- [ ] Email notifications
- [ ] SMS notifications
- [ ] Inventory management
- [ ] Employee scheduling
- [ ] Advanced analytics
- [ ] Mobile app (React Native)
- [ ] Multi-language support
- [ ] Dark mode
- [ ] Export reports (PDF/Excel)
- [ ] QR code menu
- [ ] Loyalty program

## 📝 License

This project is licensed under the ISC License.

## 👨‍💻 Author

SwiftServe Restaurant POS System

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

## 📧 Support

For support, email support@swiftserve.com or create an issue in the repository.

---

**Built with ❤️ using the MERN Stack**
