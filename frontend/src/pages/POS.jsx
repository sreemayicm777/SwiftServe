import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Search, ShoppingCart, Minus, Plus, Trash, CreditCard, Banknote, ShoppingBag } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const POS = () => {
    const [products, setProducts] = useState([]);
    const [originalProducts, setOriginalProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [cart, setCart] = useState([]);
    const [activeCategory, setActiveCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Cash');
    const { showModal } = useNotification();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [prodRes, catRes] = await Promise.all([
                    api.get('/products?limit=100'),
                    api.get('/categories')
                ]);
                const productsArray = prodRes.data.products || prodRes.data;
                setProducts(productsArray);
                setOriginalProducts(productsArray);
                setCategories(catRes.data);
            } catch (error) {
                console.error('Error fetching data:', error);
            }
        };
        fetchData();
    }, []);

    useEffect(() => {
        let filtered = originalProducts;

        if (activeCategory !== 'All') {
            filtered = filtered.filter(p => p.category && p.category._id === activeCategory);
        }

        if (searchQuery) {
            filtered = filtered.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
        }

        setProducts(filtered);
    }, [activeCategory, searchQuery, originalProducts]);

    const addToCart = (product) => {
        const existItem = cart.find((x) => x._id === product._id);
        if (existItem) {
            setCart(cart.map((x) => x._id === product._id ? { ...existItem, qty: existItem.qty + 1 } : x));
        } else {
            setCart([...cart, { ...product, qty: 1 }]);
        }
    };

    const removeFromCart = (product) => {
        const existItem = cart.find((x) => x._id === product._id);
        if (existItem.qty === 1) {
            setCart(cart.filter((x) => x._id !== product._id));
        } else {
            setCart(cart.map((x) => x._id === product._id ? { ...existItem, qty: existItem.qty - 1 } : x));
        }
    };

    const deleteFromCart = (id) => {
        setCart(cart.filter(x => x._id !== id));
    };

    const cartTotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);

    const handleCheckout = async () => {
        if (cart.length === 0) {
            showModal({ title: 'Empty Cart', message: 'Please add some delicious items to your cart before checking out.', type: 'warning' });
            return;
        }

        const orderData = {
            orderItems: cart.map(item => ({
                name: item.name,
                qty: item.qty,
                image: item.image,
                price: item.price,
                product: item._id
            })),
            totalPrice: cartTotal,
            paymentMethod
        };

        try {
            await api.post('/orders', orderData);
            showModal({ title: 'Order Placed!', message: '🍳 Your order has been successfully sent to the kitchen. Enjoy!', type: 'success' });
            setCart([]);
        } catch (error) {
            console.error(error);
            showModal({ title: 'Order Failed', message: 'Something went wrong while placing your order. Please try again.', type: 'danger' });
        }
    };

    return (
        <div className="flex flex-col md:flex-row h-screen -m-8 overflow-hidden bg-gray-100 font-sans">
            {/* Product Section */}
            <div className="flex-1 p-8 overflow-y-auto">
                {/* Header & Search */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">Order Food</h1>
                        <p className="text-gray-500">Delicious items awaiting you</p>
                    </div>
                    <div className="relative w-full max-w-sm">
                        <input
                            type="text"
                            placeholder="Search for food..."
                            className="w-full pl-10 pr-4 py-3 rounded-xl border-none shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-red bg-white"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <Search className="absolute left-3 top-3.5 text-gray-400" size={20} />
                    </div>
                </div>

                {/* Categories */}
                <div className="flex space-x-4 mb-8 overflow-x-auto pb-4 scrollbar-hide">
                    <button
                        onClick={() => setActiveCategory('All')}
                        className={`px-6 py-2 rounded-full whitespace-nowrap transition-all shadow-sm ${activeCategory === 'All' ? 'bg-brand-red text-white shadow-md transform scale-105' : 'bg-white text-gray-700 hover:bg-gray-50 hover:shadow'}`}
                    >
                        All
                    </button>
                    {categories.map(cat => (
                        <button
                            key={cat._id}
                            onClick={() => setActiveCategory(cat._id)}
                            className={`px-6 py-2 rounded-full whitespace-nowrap transition-all shadow-sm ${activeCategory === cat._id ? 'bg-brand-red text-white shadow-md transform scale-105' : 'bg-white text-gray-700 hover:bg-gray-50 hover:shadow'}`}
                        >
                            {cat.name}
                        </button>
                    ))}
                </div>

                {/* Product Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {products.map(product => (
                        <div
                            key={product._id}
                            onClick={() => product.inStock && addToCart(product)}
                            className={`bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] transition-all duration-300 cursor-pointer overflow-hidden group border border-gray-100 flex flex-col ${!product.inStock ? 'opacity-75 grayscale-[0.5]' : ''}`}
                        >
                            <div className="h-48 relative overflow-hidden">
                                {product.image ? (
                                    <img
                                        src={product.image.startsWith('http') ? product.image : `http://localhost:5000${product.image}`}
                                        alt={product.name}
                                        className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500"
                                    />
                                ) : (
                                    <div className="flex items-center justify-center h-full bg-gray-50 text-gray-300">
                                        <ShoppingBag size={48} />
                                    </div>
                                )}
                                {!product.inStock && (
                                    <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center z-10">
                                        <span className="bg-white text-gray-900 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-xl">
                                            Sold Out
                                        </span>
                                    </div>
                                )}
                                <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-gray-700 shadow-sm border border-gray-100">
                                    30 min
                                </div>
                            </div>
                            <div className="p-5 flex-1 flex flex-col">
                                <div className="flex justify-between items-start mb-1">
                                    <h3 className="font-bold text-gray-800 text-lg line-clamp-1 group-hover:text-brand-red transition-colors">{product.name}</h3>
                                    <span className="bg-green-600/10 text-green-700 text-[10px] px-2 py-0.5 rounded font-bold tracking-wider">4.2 ★</span>
                                </div>
                                <p className="text-gray-400 text-sm mb-4 line-clamp-2 flex-1">{product.category?.name || 'Delicious food'}</p>
                                <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-100">
                                    <span className="text-gray-800 font-black text-lg">₹{product.price}</span>
                                    <button
                                        disabled={!product.inStock}
                                        className={`px-6 py-2 rounded-xl text-sm font-bold shadow-lg transition-all transform ${product.inStock ? 'bg-brand-red text-white hover:bg-red-600 shadow-brand-red/20 hover:-translate-y-0.5 active:translate-y-0' : 'bg-gray-200 text-gray-400 shadow-none cursor-not-allowed'}`}
                                    >
                                        {product.inStock ? 'ADD' : 'SOLD OUT'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Cart Sidebar */}
            <div className="w-full md:w-96 bg-white shadow-2xl flex flex-col h-full z-10">
                <div className="p-6 border-b">
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        My Order
                    </h2>
                    <p className="text-sm text-gray-400">{cart.reduce((acc, item) => acc + item.qty, 0)} items selected</p>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {cart.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-4">
                            <ShoppingBag size={64} className="opacity-20" />
                            <p>Your cart is empty</p>
                            <p className="text-xs text-center max-w-[200px]">Add items from the menu to see them here.</p>
                        </div>
                    ) : (
                        cart.map(item => (
                            <div key={item._id} className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors group border border-transparent hover:border-gray-100">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 rounded-sm border-[2px] border-green-600 flex items-center justify-center">
                                            <div className="w-2 h-2 rounded-full bg-green-600"></div>
                                        </div>
                                        <h4 className="font-semibold text-gray-800">{item.name}</h4>
                                    </div>
                                    <p className="text-sm text-gray-500 ml-6">₹{item.price}</p>
                                </div>
                                <div className="flex items-center bg-brand-red/5 rounded-lg border border-brand-red/20">
                                    <button onClick={(e) => { e.stopPropagation(); removeFromCart(item); }} className="p-1 px-3 text-brand-red hover:bg-brand-red hover:text-white rounded-l-lg transition-colors font-bold">
                                        -
                                    </button>
                                    <span className="font-bold w-6 text-center text-sm text-brand-red">{item.qty}</span>
                                    <button onClick={(e) => { e.stopPropagation(); addToCart(item); }} className="p-1 px-3 text-brand-red hover:bg-brand-red hover:text-white rounded-r-lg transition-colors font-bold">
                                        +
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="p-6 bg-white border-t shadow-[0_-5px_20px_rgba(0,0,0,0.05)]">
                    <div className="space-y-2 mb-4">
                        <div className="flex justify-between text-gray-500 text-sm">
                            <span>Item Total</span>
                            <span>₹{cartTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-gray-500 text-sm">
                            <span>Taxes & Charges</span>
                            <span>₹{(cartTotal * 0.1).toFixed(2)}</span>
                        </div>
                        <div className="border-t border-dashed my-2"></div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-800 font-bold text-lg">To Pay</span>
                            <span className="font-bold text-xl text-gray-800">₹{(cartTotal * 1.1).toFixed(2)}</span>
                        </div>
                    </div>

                    <button
                        onClick={handleCheckout}
                        disabled={cart.length === 0}
                        className="w-full bg-brand-red text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-brand-red/30 hover:bg-red-600 hover:shadow-red-600/40 transition-all transform active:scale-95 disabled:bg-gray-300 disabled:shadow-none disabled:cursor-not-allowed flex justify-between px-6 items-center"
                    >
                        <span>Checkout</span>
                        <span>₹{(cartTotal * 1.1).toFixed(2)}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default POS;
