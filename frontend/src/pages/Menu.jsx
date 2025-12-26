import { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import AuthContext from '../context/AuthContext';
import { Plus, Trash2, Edit, Minus, ShoppingBag, ShoppingCart, X, Grid3x3, List, ArrowUpDown } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import toast from 'react-hot-toast';
import ReviewModal from '../components/ReviewModal';

const Menu = () => {
    const { user } = useContext(AuthContext);
    const [activeTab, setActiveTab] = useState('products');
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [keyword, setKeyword] = useState('');
    const [uploading, setUploading] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const { showModal, showConfirm } = useNotification();
    const [reviewModalOpen, setReviewModalOpen] = useState(false);
    const [selectedProductId, setSelectedProductId] = useState(null);

    // Form States
    const [newCategory, setNewCategory] = useState('');
    const [newCategoryType, setNewCategoryType] = useState('veg');
    const [newProduct, setNewProduct] = useState({ name: '', price: '', category: '', type: 'veg', image: '' });
    const [editProductDetails, setEditProductDetails] = useState({ name: '', price: '', category: '', type: 'veg', image: '' });
    const [filteredCategories, setFilteredCategories] = useState([]);
    const [filteredCategoriesEdit, setFilteredCategoriesEdit] = useState([]);

    const uploadFileHandler = async (e, isEdit = false) => {
        const file = e.target.files[0];
        const formData = new FormData();
        formData.append('image', file);
        setUploading(true);

        try {
            const config = {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            };

            const { data } = await api.post('/upload', formData, config);
            if (isEdit) {
                setEditProductDetails(prev => ({ ...prev, image: data }));
            } else {
                setNewProduct(prev => ({ ...prev, image: data }));
            }
            setUploading(false);
        } catch (error) {
            console.error(error);
            showModal({ title: 'Upload Failed', message: 'The image could not be uploaded. Please check the file type and size.', type: 'danger' });
            setUploading(false);
        }
    };

    // Cart Logic
    const [cart, setCart] = useState({}); // { [productId]: quantity }
    // Local selection state for "Add X items" logic
    const [selectedQuantities, setSelectedQuantities] = useState({}); // { [productId]: number } (default 1)
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [paymentType, setPaymentType] = useState('Cash');

    const updateQuantity = (productId, delta) => {
        setCart(prev => {
            const currentQty = prev[productId] || 0;
            const newQty = Math.max(0, currentQty + delta);
            if (newQty === 0) {
                const { [productId]: _, ...rest } = prev;
                return rest;
            }
            return { ...prev, [productId]: newQty };
        });
    };

    const addToCart = (productId) => {
        const qtyToAdd = selectedQuantities[productId] || 1;
        updateQuantity(productId, qtyToAdd);
        toast.success(`Added ${qtyToAdd} items to order!`);
    };

    const updateSelection = (productId, delta) => {
        setSelectedQuantities(prev => {
            const current = prev[productId] || 1;
            const newVal = Math.max(1, current + delta); // Min 1
            return { ...prev, [productId]: newVal };
        });
    };

    const getQuantity = (productId) => cart[productId] || 0;
    const getSelection = (productId) => selectedQuantities[productId] || 1;

    // Cart Derived State
    const cartItems = Object.keys(cart).map(id => {
        const product = products.find(p => p._id === id);
        return product ? { ...product, qty: cart[id] } : null;
    }).filter(Boolean);

    const totalItems = cartItems.reduce((acc, item) => acc + item.qty, 0);
    const totalPrice = cartItems.reduce((acc, item) => acc + item.qty * item.price, 0);

    const handlePlaceOrder = async () => {
        if (cartItems.length === 0) return;

        try {
            const tableData = localStorage.getItem('selectedTable');
            const tableId = tableData ? JSON.parse(tableData)._id : null;

            const orderData = {
                orderItems: cartItems.map(item => ({
                    product: item._id,
                    name: item.name,
                    price: item.price,
                    qty: item.qty
                })),
                totalPrice,
                paymentType,
                table: tableId
            };

            await api.post('/orders', orderData);
            showModal({ title: 'Order Placed!', message: '🍳 Your delicious order has been sent to the kitchen. Enjoy!', type: 'success' });
            setCart({});
            setIsCartOpen(false);
        } catch (error) {
            console.error("Order Error:", error);
            showModal({ title: 'Order Failed', message: error.response?.data?.message || 'Something went wrong while placing your order.', type: 'danger' });
        }
    };

    // Filter Logic
    const [filters, setFilters] = useState({
        type: 'all',
        category: 'all',
        maxPrice: 1000,
        minRating: 0
    });
    const [filteredProducts, setFilteredProducts] = useState([]);

    // Admin Dish List Enhancement States
    const [sortBy, setSortBy] = useState('name-asc');
    const [adminCategoryFilter, setAdminCategoryFilter] = useState('all');
    const [stockFilter, setStockFilter] = useState('all');
    const [viewMode, setViewMode] = useState('grid');

    useEffect(() => {
        let result = products;

        if (filters.type !== 'all') {
            result = result.filter(p => p.category?.type === filters.type);
        }

        if (filters.category !== 'all') {
            result = result.filter(p => p.category?._id === filters.category);
        }

        result = result.filter(p => p.price <= filters.maxPrice);

        if (filters.minRating > 0) {
            result = result.filter(p => (p.rating || 0) >= filters.minRating);
        }

        setFilteredProducts(result);
    }, [filters, products]);

    const isAdminOrKitchen = ['admin', 'kitchen'].includes(user?.role);

    const getAdminProducts = () => {
        let result = [...products];
        if (adminCategoryFilter !== 'all') {
            result = result.filter(p => p.category?._id === adminCategoryFilter);
        }
        if (stockFilter === 'in-stock') {
            result = result.filter(p => p.inStock !== false);
        } else if (stockFilter === 'out-of-stock') {
            result = result.filter(p => p.inStock === false);
        }
        switch (sortBy) {
            case 'name-asc':
                result.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'name-desc':
                result.sort((a, b) => b.name.localeCompare(a.name));
                break;
            case 'price-low':
                result.sort((a, b) => a.price - b.price);
                break;
            case 'price-high':
                result.sort((a, b) => b.price - a.price);
                break;
            case 'category':
                result.sort((a, b) => (a.category?.name || '').localeCompare(b.category?.name || ''));
                break;
            case 'stock':
                result.sort((a, b) => {
                    const aStock = a.inStock !== false ? 1 : 0;
                    const bStock = b.inStock !== false ? 1 : 0;
                    return bStock - aStock;
                });
                break;
            default:
                break;
        }
        return result;
    };

    useEffect(() => {
        fetchData();
    }, [page, keyword]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [catRes, prodRes] = await Promise.all([
                api.get('/categories'),
                api.get(`/products?page=${page}&keyword=${keyword}`)
            ]);
            setCategories(catRes.data);
            setProducts(prodRes.data.products);
            setPages(prodRes.data.pages);
            setTotal(prodRes.data.total);
        } catch (error) {
            console.error("Error fetching data:", error);
        }
        setLoading(false);
    };

    useEffect(() => {
        if (newProduct.type) {
            setFilteredCategories(categories.filter(cat => cat.type === newProduct.type));
        } else {
            setFilteredCategories([]);
        }
    }, [newProduct.type, categories]);

    useEffect(() => {
        if (editProductDetails.type) {
            setFilteredCategoriesEdit(categories.filter(cat => cat.type === editProductDetails.type));
        } else {
            setFilteredCategoriesEdit([]);
        }
    }, [editProductDetails.type, categories]);

    const handleAddCategory = async (e) => {
        e.preventDefault();
        try {
            await api.post('/categories', { name: newCategory, type: newCategoryType });
            setNewCategory('');
            fetchData();
        } catch (error) {
            console.error("Error adding category:", error);
            showModal({ title: 'Error', message: error.response?.data?.message || 'Failed to add subcategory.', type: 'danger' });
        }
    };

    const handleAddProduct = async (e) => {
        e.preventDefault();
        try {
            await api.post('/products', newProduct);
            setNewProduct({ name: '', price: '', category: '', type: 'veg', image: '' });
            fetchData();
            toast.success('Dish added successfully!');
        } catch (error) {
            showModal({ title: 'Error', message: error.response?.data?.message || 'Failed to add dish.', type: 'danger' });
        }
    };

    const handleEditClick = (prod) => {
        setEditingProduct(prod);
        setEditProductDetails({
            name: prod.name,
            price: prod.price,
            category: prod.category?._id || '',
            type: prod.category?.type || 'veg',
            image: prod.image || ''
        });
        setIsEditModalOpen(true);
    };

    const handleUpdateProduct = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/products/${editingProduct._id}`, editProductDetails);
            setEditingProduct(null);
            fetchData();
            toast.success('Dish updated successfully! ✨');
        } catch (error) {
            showModal({ title: 'Update Failed', message: error.response?.data?.message || 'Could not update the dish.', type: 'danger' });
        }
    };

    const handleDeleteProduct = async (id) => {
        showConfirm({
            title: 'Delete Dish',
            message: 'Are you sure you want to remove this dish from the menu? this action cannot be undone.',
            type: 'danger',
            confirmLabel: 'Delete Now',
            onConfirm: async () => {
                try {
                    await api.delete(`/products/${id}`);
                    fetchData();
                    toast.success('Dish deleted');
                } catch (error) {
                    console.error(error);
                }
            }
        });
    };

    const handleDeleteCategory = async (id) => {
        showConfirm({
            title: 'Delete SubCategory',
            message: 'Are you sure you want to delete this subcategory? All linked dishes will lose their category assignment.',
            type: 'danger',
            confirmLabel: 'Delete Now',
            onConfirm: async () => {
                try {
                    await api.delete(`/categories/${id}`);
                    fetchData();
                    toast.success('Category deleted');
                } catch (error) {
                    console.error(error);
                }
            }
        });
    };

    return (
        <div>
            <h1 className="text-3xl font-bold mb-6 text-gray-800">
                {isAdminOrKitchen ? 'Menu Management' : 'Our Menu'}
            </h1>

            {/* Floating Cart Icon (User Only) */}
            {!isAdminOrKitchen && totalItems > 0 && (
                <button
                    onClick={() => setIsCartOpen(true)}
                    className="fixed bottom-6 right-24 w-16 h-16 bg-brand-red text-white rounded-full shadow-2xl flex items-center justify-center z-50 hover:scale-110 active:scale-95 transition-all animate-bounce-subtle"
                >
                    <ShoppingBag size={28} />
                    <span className="absolute -top-1 -right-1 bg-yellow-400 text-brand-red text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full border-2 border-white">
                        {totalItems}
                    </span>
                </button>
            )}

            {/* Cart Modal Drawer */}
            {isCartOpen && (
                <div className="fixed inset-0 bg-black/50 z-[60] flex justify-end">
                    <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-in-right">
                        <div className="p-6 border-b flex justify-between items-center bg-gray-50 text-gray-800">
                            <h2 className="text-xl font-bold flex items-center gap-2">
                                <ShoppingCart size={24} className="text-brand-red" /> Your Order
                            </h2>
                            <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {cartItems.length === 0 ? (
                                <div className="text-center text-gray-500 mt-10">
                                    <ShoppingBag size={48} className="mx-auto mb-4 opacity-20" />
                                    Your cart is empty
                                </div>
                            ) : (
                                cartItems.map(item => (
                                    <div key={item._id} className="flex justify-between items-center border-b pb-4 last:border-0 border-gray-100">
                                        <div className="flex items-center gap-4">
                                            <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center text-2xl">
                                                {item.image ? (
                                                    <img
                                                        src={item.image.startsWith('http') ? item.image : `http://localhost:5000${item.image}`}
                                                        alt={item.name}
                                                        className="w-full h-full object-cover rounded-lg"
                                                    />
                                                ) : '🍽️'}
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-gray-800">{item.name}</h3>
                                                <p className="text-sm text-gray-500">₹{item.price} x {item.qty}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center bg-gray-50 rounded-xl p-1 border border-gray-100">
                                            <button
                                                onClick={() => updateQuantity(item._id, -1)}
                                                className="w-8 h-8 flex items-center justify-center font-bold text-gray-600 hover:text-brand-red transition-colors"
                                            >
                                                -
                                            </button>
                                            <span className="w-8 text-center font-bold text-gray-800">{item.qty}</span>
                                            <button
                                                onClick={() => updateQuantity(item._id, 1)}
                                                className="w-8 h-8 flex items-center justify-center font-bold text-gray-600 hover:text-green-600 transition-colors"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="p-6 border-t bg-gray-50">
                            <div className="flex justify-between items-center mb-6">
                                <span className="text-gray-500 font-medium">Grand Total</span>
                                <span className="text-2xl font-bold text-gray-800">${totalPrice.toFixed(2)}</span>
                            </div>

                            <div className="mb-6 space-y-3">
                                <span className="text-sm font-bold text-gray-400 uppercase tracking-widest">Payment Method</span>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        onClick={() => setPaymentType('Online')}
                                        className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${paymentType === 'Online' ? 'border-brand-red bg-red-50 text-brand-red' : 'border-gray-100 hover:border-gray-200 text-gray-400'}`}
                                    >
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${paymentType === 'Online' ? 'bg-brand-red text-white' : 'bg-gray-100'}`}>
                                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="5" rx="2" /><line x1="2" x2="22" y1="10" y2="10" /></svg>
                                        </div>
                                        <span className="font-bold text-sm">Online</span>
                                    </button>
                                    <button
                                        onClick={() => setPaymentType('Cash')}
                                        className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${paymentType === 'Cash' ? 'border-brand-red bg-red-50 text-brand-red' : 'border-gray-100 hover:border-gray-200 text-gray-400'}`}
                                    >
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${paymentType === 'Cash' ? 'bg-brand-red text-white' : 'bg-gray-100'}`}>
                                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
                                        </div>
                                        <span className="font-bold text-sm">Cash</span>
                                    </button>
                                </div>
                            </div>
                            <button
                                onClick={handlePlaceOrder}
                                disabled={cartItems.length === 0}
                                className="w-full bg-brand-red text-white py-4 rounded-2xl font-bold text-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-brand-red/20 transition-all active:scale-95"
                            >
                                Confirm Order
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isAdminOrKitchen && (
                <div className="flex space-x-4 mb-6">
                    <button
                        onClick={() => setActiveTab('products')}
                        className={`px-4 py-2 rounded ${activeTab === 'products' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                    >
                        Dishes
                    </button>
                    <button
                        onClick={() => setActiveTab('categories')}
                        className={`px-4 py-2 rounded ${activeTab === 'categories' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                    >
                        SubCategories
                    </button>
                </div>
            )}

            {activeTab === 'categories' && isAdminOrKitchen && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-white p-6 rounded-lg shadow">
                        <h2 className="text-xl font-bold mb-4">Add SubCategory</h2>
                        <form onSubmit={handleAddCategory} className="flex flex-col gap-4">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="SubCategory Name"
                                    value={newCategory}
                                    onChange={(e) => setNewCategory(e.target.value)}
                                    className="flex-1 p-2 border rounded"
                                    required
                                />
                                <select
                                    value={newCategoryType}
                                    onChange={(e) => setNewCategoryType(e.target.value)}
                                    className="p-2 border rounded bg-white"
                                >
                                    <option value="veg">Select Main Category (Veg)</option>
                                    <option value="non-veg">Select Main Category (Non-Veg)</option>
                                </select>
                                <button type="submit" className="bg-green-600 text-white p-2 rounded flex items-center">
                                    <Plus size={20} />
                                </button>
                            </div>
                        </form>
                    </div>

                    <div className="bg-white p-6 rounded-lg shadow">
                        <h2 className="text-xl font-bold mb-4">Existing Categories</h2>
                        <div className="mb-4">
                            <h3 className="text-sm font-bold text-green-700 uppercase tracking-wide mb-2">Veg</h3>
                            <div className="space-y-4 mb-6">
                                {categories.filter(c => c.type === 'veg' || !c.type).map(cat => (
                                    <div key={cat._id} className="bg-green-50 rounded p-3 border border-green-100 flex justify-between items-center">
                                        <span className="font-semibold text-green-900">{cat.name}</span>
                                        <button onClick={() => handleDeleteCategory(cat._id)} className="text-red-500 hover:text-red-700">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <h3 className="text-sm font-bold text-red-700 uppercase tracking-wide mb-2">Non-Veg</h3>
                            <div className="space-y-4">
                                {categories.filter(c => c.type === 'non-veg').map(cat => (
                                    <div key={cat._id} className="bg-red-50 rounded p-3 border border-red-100 flex justify-between items-center">
                                        <span className="font-semibold text-red-900">{cat.name}</span>
                                        <button onClick={() => handleDeleteCategory(cat._id)} className="text-red-500 hover:text-red-700">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'products' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Add Dish Form - Only for Admin */}
                    {isAdminOrKitchen && (
                        <div className="bg-white p-6 rounded-lg shadow md:col-span-1 h-fit">
                            <h2 className="text-xl font-bold mb-4">Add Dish</h2>
                            <form onSubmit={handleAddProduct} className="space-y-4">
                                <input
                                    type="text"
                                    placeholder="Dish Name"
                                    value={newProduct.name}
                                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                                    className="w-full p-2 border rounded"
                                    required
                                />
                                <input
                                    type="number"
                                    placeholder="Price"
                                    value={newProduct.price}
                                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                                    className="w-full p-2 border rounded"
                                    required
                                />
                                <select
                                    value={newProduct.type}
                                    onChange={(e) => setNewProduct({ ...newProduct, type: e.target.value, category: '' })}
                                    className="w-full p-2 border rounded"
                                    required
                                >
                                    <option value="veg">Main Category: Veg</option>
                                    <option value="non-veg">Main Category: Non-Veg</option>
                                </select>
                                <select
                                    value={newProduct.category}
                                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                                    className="w-full p-2 border rounded"
                                    required
                                >
                                    <option value="">Select SubCategory</option>
                                    {filteredCategories.map(cat => (
                                        <option key={cat._id} value={cat._id}>{cat.name}</option>
                                    ))}
                                </select>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Dish Image</label>
                                    <div className="flex flex-col gap-3">
                                        <input
                                            type="text"
                                            placeholder="Paste Image URL..."
                                            value={newProduct.image}
                                            onChange={(e) => setNewProduct({ ...newProduct, image: e.target.value })}
                                            className="w-full p-2 border rounded text-sm"
                                        />
                                        <div className="relative">
                                            <input
                                                type="file"
                                                onChange={uploadFileHandler}
                                                className="hidden"
                                                id="dish-image-upload"
                                                accept="image/*"
                                            />
                                            <label
                                                htmlFor="dish-image-upload"
                                                className="flex items-center justify-center gap-2 w-full p-2 border-2 border-dashed border-gray-200 rounded-lg hover:border-brand-red hover:bg-red-50 cursor-pointer transition-all text-sm font-bold text-gray-500"
                                            >
                                                {uploading ? (
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-4 h-4 border-2 border-brand-red border-t-transparent rounded-full animate-spin" />
                                                        Uploading...
                                                    </div>
                                                ) : (
                                                    <>
                                                        <Plus size={16} />
                                                        Upload from Computer
                                                    </>
                                                )}
                                            </label>
                                        </div>
                                    </div>
                                    {newProduct.image && (
                                        <p className="text-[10px] text-green-600 font-bold break-all">
                                            ✓ Ready: {newProduct.image}
                                        </p>
                                    )}
                                </div>
                                <button type="submit" className="w-full bg-green-600 text-white p-2 rounded hover:bg-green-700">
                                    Add Dish
                                </button>
                            </form>
                        </div>
                    )}

                    {/* Dish List */}
                    <div className={`${isAdminOrKitchen ? 'md:col-span-2' : 'col-span-full'}`}>
                        {/* Filters Section (User Only) */}
                        {!isAdminOrKitchen && (
                            <div className="bg-white p-4 rounded-lg shadow mb-6 border border-gray-100">
                                <h3 className="font-bold text-gray-700 mb-3 flex items-center">
                                    <span className="mr-2">🔍</span> Filters
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                    <select
                                        value={filters.type}
                                        onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                                        className="p-2 border rounded-lg text-sm"
                                    >
                                        <option value="all">All Types</option>
                                        <option value="veg">Veg Only</option>
                                        <option value="non-veg">Non-Veg Only</option>
                                    </select>
                                    <select
                                        value={filters.category}
                                        onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                                        className="p-2 border rounded-lg text-sm"
                                    >
                                        <option value="all">All Categories</option>
                                        {categories.map(cat => (
                                            <option key={cat._id} value={cat._id}>{cat.name}</option>
                                        ))}
                                    </select>
                                    <div className="flex items-center space-x-2">
                                        <span className="text-sm font-medium text-gray-600">Max Price: ${filters.maxPrice}</span>
                                        <input
                                            type="range"
                                            min="0"
                                            max="1000"
                                            step="10"
                                            value={filters.maxPrice}
                                            onChange={(e) => setFilters({ ...filters, maxPrice: Number(e.target.value) })}
                                            className="flex-1"
                                        />
                                    </div>
                                    <select
                                        value={filters.minRating}
                                        onChange={(e) => setFilters({ ...filters, minRating: Number(e.target.value) })}
                                        className="p-2 border rounded-lg text-sm"
                                    >
                                        <option value="0">All Ratings</option>
                                        <option value="4">4+ Stars</option>
                                        <option value="4.5">4.5+ Stars</option>
                                        <option value="5">5 Stars</option>
                                    </select>
                                </div>
                                <div className="mt-4 relative group">
                                    <input
                                        type="text"
                                        placeholder="Search for a dish (e.g. Pasta, Burger...)"
                                        value={keyword}
                                        onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
                                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-red/50 transition-all group-hover:border-gray-300 shadow-sm"
                                    />
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-brand-red font-bold transition-colors">🔍</span>
                                </div>
                            </div>
                        )}

                        {isAdminOrKitchen && (
                            <div className="mb-6 space-y-4">
                                {/* Search Bar */}
                                <div className="relative group">
                                    <input
                                        type="text"
                                        placeholder="Search dishes by name..."
                                        value={keyword}
                                        onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
                                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all group-hover:border-gray-300 shadow-sm"
                                    />
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-blue-500 font-bold transition-colors">🔍</span>
                                </div>

                                {/* Filter and Sort Controls */}
                                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                        {/* Sort Dropdown */}
                                        <div className="flex flex-col gap-1">
                                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                                                <ArrowUpDown size={14} />
                                                Sort By
                                            </label>
                                            <select
                                                value={sortBy}
                                                onChange={(e) => setSortBy(e.target.value)}
                                                className="p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500/50 focus:outline-none"
                                            >
                                                <option value="name-asc">Name (A-Z)</option>
                                                <option value="name-desc">Name (Z-A)</option>
                                                <option value="price-low">Price (Low-High)</option>
                                                <option value="price-high">Price (High-Low)</option>
                                                <option value="category">Category</option>
                                                <option value="stock">Stock Status</option>
                                            </select>
                                        </div>

                                        {/* Category Filter */}
                                        <div className="flex flex-col gap-1">
                                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                                Category
                                            </label>
                                            <select
                                                value={adminCategoryFilter}
                                                onChange={(e) => setAdminCategoryFilter(e.target.value)}
                                                className="p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500/50 focus:outline-none"
                                            >
                                                <option value="all">All Categories</option>
                                                {categories.map(cat => (
                                                    <option key={cat._id} value={cat._id}>{cat.name}</option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Stock Filter */}
                                        <div className="flex flex-col gap-1">
                                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                                Stock Status
                                            </label>
                                            <select
                                                value={stockFilter}
                                                onChange={(e) => setStockFilter(e.target.value)}
                                                className="p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500/50 focus:outline-none"
                                            >
                                                <option value="all">All Items</option>
                                                <option value="in-stock">In Stock</option>
                                                <option value="out-of-stock">Out of Stock</option>
                                            </select>
                                        </div>

                                        {/* View Toggle */}
                                        <div className="flex flex-col gap-1">
                                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                                View Mode
                                            </label>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => setViewMode('grid')}
                                                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-bold text-sm transition-all ${viewMode === 'grid' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                                >
                                                    <Grid3x3 size={16} />
                                                    Grid
                                                </button>
                                                <button
                                                    onClick={() => setViewMode('table')}
                                                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-bold text-sm transition-all ${viewMode === 'table' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                                >
                                                    <List size={16} />
                                                    Table
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        <h2 className="text-xl font-bold mb-4 text-center sm:text-left">{isAdminOrKitchen ? 'Dish List' : 'Available Dishes'}</h2>


                        {(!isAdminOrKitchen || viewMode === 'grid') && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                {(isAdminOrKitchen ? getAdminProducts() : filteredProducts).map(prod => {
                                    const qty = getQuantity(prod._id);
                                    return (
                                        <div key={prod._id} className="bg-white rounded-xl shadow-md hover:shadow-xl transition-shadow overflow-hidden flex flex-col border border-gray-100 relative">
                                            <div className="h-40 bg-gray-200 flex items-center justify-center relative overflow-hidden group">
                                                {prod.image ? (
                                                    <img
                                                        src={prod.image.startsWith('http') ? prod.image : `http://localhost:5000${prod.image}`}
                                                        alt={prod.name}
                                                        className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500"
                                                    />
                                                ) : (
                                                    <div className="text-5xl text-gray-300">🍽️</div>
                                                )}
                                                <span className="absolute top-2 right-2 px-3 py-1 text-xs font-bold rounded-full uppercase bg-white/90 text-gray-800 shadow-sm backdrop-blur-sm">
                                                    {prod.category?.name || 'Dish'}
                                                </span>
                                                <button
                                                    onClick={() => {
                                                        setSelectedProductId(prod._id);
                                                        setReviewModalOpen(true);
                                                    }}
                                                    className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded flex items-center backdrop-blur-sm hover:bg-black/90 transition-colors z-10"
                                                    title="View Reviews"
                                                >
                                                    ⭐ {prod.rating ? prod.rating.toFixed(1) : 'New'} ({prod.numReviews || 0})
                                                </button>
                                                {!prod.inStock && (
                                                    <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-20 flex items-center justify-center">
                                                        <span className="bg-red-600 text-white px-4 py-2 rounded-xl font-black text-sm uppercase tracking-widest shadow-lg transform -rotate-12 border-2 border-white">
                                                            Out of Stock
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="p-4 flex flex-col flex-1">
                                                <div className="flex justify-between items-start mb-2">
                                                    <h3 className="font-bold text-gray-800 text-lg leading-tight line-clamp-2">{prod.name}</h3>
                                                    <span className="bg-green-100 text-green-800 text-sm font-bold px-2 py-1 rounded-full whitespace-nowrap">
                                                        ₹{prod.price}
                                                    </span>
                                                </div>

                                                <div className="mt-auto pt-4 flex flex-col gap-3">
                                                    {isAdminOrKitchen ? (
                                                        <div className="flex gap-2">
                                                            <button
                                                                onClick={() => handleEditClick(prod)}
                                                                className="flex-1 flex items-center justify-center gap-1.5 text-blue-500 hover:bg-blue-50 py-2 px-1 rounded-lg transition-colors border border-blue-200 text-sm font-bold"
                                                            >
                                                                <Edit size={16} />
                                                                <span>Edit</span>
                                                            </button>
                                                            <button
                                                                onClick={() => handleDeleteProduct(prod._id)}
                                                                className="flex-1 flex items-center justify-center gap-1.5 text-red-500 hover:bg-red-50 py-2 px-1 rounded-lg transition-colors border border-red-200 text-sm font-bold"
                                                            >
                                                                <Trash2 size={16} />
                                                                <span>Delete</span>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            {/* Quantity Selector (Always Visible) */}
                                                            <div className={`flex items-center justify-between bg-gray-50 rounded-lg p-1 border border-gray-200 ${!prod.inStock ? 'opacity-50 pointer-events-none' : ''}`}>
                                                                <button
                                                                    onClick={() => updateSelection(prod._id, -1)}
                                                                    className="w-8 h-8 flex items-center justify-center bg-white rounded shadow-sm text-gray-600 hover:bg-gray-100 font-bold"
                                                                >
                                                                    -
                                                                </button>
                                                                <span className="font-bold text-gray-800">{getSelection(prod._id)}</span>
                                                                <button
                                                                    onClick={() => updateSelection(prod._id, 1)}
                                                                    className="w-8 h-8 flex items-center justify-center bg-white rounded shadow-sm text-gray-600 hover:bg-gray-100 font-bold"
                                                                >
                                                                    +
                                                                </button>
                                                            </div>

                                                            {/* Add to Order Button */}
                                                            <button
                                                                onClick={() => prod.inStock && addToCart(prod._id)}
                                                                disabled={!prod.inStock}
                                                                className={`w-full py-2 rounded-lg font-bold transition-colors shadow-sm transform flex justify-center items-center gap-2 ${prod.inStock ? 'bg-brand-orange text-white hover:bg-orange-600 active:scale-95' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                                                            >
                                                                <span>{prod.inStock ? 'Add to Order' : 'Unavailable'}</span>
                                                                {qty > 0 && (
                                                                    <span className="bg-white/20 px-2 py-0.5 rounded text-xs">
                                                                        In Cart: {qty}
                                                                    </span>
                                                                )}
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}

                        {/* Table View (Admin Only) */}
                        {isAdminOrKitchen && viewMode === 'table' && (
                            <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-200">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-50 border-b border-gray-200">
                                            <tr>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Image</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Name</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Category</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Price</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Stock</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Rating</th>
                                                <th className="px-4 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                            {getAdminProducts().map(prod => (
                                                <tr key={prod._id} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-4 py-3">
                                                        <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                                                            {prod.image ? (
                                                                <img
                                                                    src={prod.image.startsWith('http') ? prod.image : `http://localhost:5000${prod.image}`}
                                                                    alt={prod.name}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <span className="text-2xl">🍽️</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="font-bold text-gray-800">{prod.name}</div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="inline-flex px-2 py-1 text-xs font-bold rounded-full bg-gray-100 text-gray-700">
                                                            {prod.category?.name || 'N/A'}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="font-bold text-green-600">₹{prod.price}</span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {prod.inStock !== false ? (
                                                            <span className="inline-flex items-center px-2 py-1 text-xs font-bold rounded-full bg-green-100 text-green-700">
                                                                <span className="w-2 h-2 bg-green-500 rounded-full mr-1.5"></span>
                                                                In Stock
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-2 py-1 text-xs font-bold rounded-full bg-red-100 text-red-700">
                                                                <span className="w-2 h-2 bg-red-500 rounded-full mr-1.5"></span>
                                                                Out of Stock
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-1">
                                                            <span className="text-yellow-500">⭐</span>
                                                            <span className="font-bold text-gray-700">
                                                                {prod.rating ? prod.rating.toFixed(1) : 'New'}
                                                            </span>
                                                            <span className="text-xs text-gray-500">({prod.numReviews || 0})</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center justify-center gap-2">
                                                            <button
                                                                onClick={() => handleEditClick(prod)}
                                                                className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                                                                title="Edit"
                                                            >
                                                                <Edit size={18} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDeleteProduct(prod._id)}
                                                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                                title="Delete"
                                                            >
                                                                <Trash2 size={18} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                {getAdminProducts().length === 0 && (
                                    <div className="text-center py-12 text-gray-500">
                                        <div className="text-4xl mb-2">📭</div>
                                        <p className="font-bold">No dishes found</p>
                                        <p className="text-sm">Try adjusting your filters</p>
                                    </div>
                                )}
                            </div>
                        )}


                        {/* Pagination */}
                        {pages > 1 && (
                            <div className="flex justify-center items-center gap-4 mt-10 mb-6">
                                <button
                                    onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                                    disabled={page === 1}
                                    className={`px-6 py-2 rounded-xl font-bold transition-all ${page === 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white border-2 border-brand-red text-brand-red hover:bg-red-50 active:scale-95 shadow-lg'}`}
                                >
                                    Previous
                                </button>
                                <span className="font-bold text-gray-700">
                                    Page {page} of {pages}
                                </span>
                                <button
                                    onClick={() => setPage(prev => Math.min(prev + 1, pages))}
                                    disabled={page === pages}
                                    className={`px-6 py-2 rounded-xl font-bold transition-all ${page === pages ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white border-2 border-brand-red text-brand-red hover:bg-red-50 active:scale-95 shadow-lg'}`}
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
            {/* Edit Dish Modal */}
            {isEditModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-scale-in">
                        <div className="p-6 border-b flex justify-between items-center bg-gray-50">
                            <h2 className="text-xl font-bold flex items-center gap-2">
                                <Edit size={24} className="text-blue-500" /> Edit Dish
                            </h2>
                            <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-gray-200 rounded-full transition-colors font-bold text-gray-500">
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleUpdateProduct} className="p-6 space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Dish Name</label>
                                <input
                                    type="text"
                                    placeholder="Enter dish name"
                                    value={editProductDetails.name}
                                    onChange={(e) => setEditProductDetails({ ...editProductDetails, name: e.target.value })}
                                    className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500/50 outline-none"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Price (₹)</label>
                                    <input
                                        type="number"
                                        placeholder="Enter price"
                                        value={editProductDetails.price}
                                        onChange={(e) => setEditProductDetails({ ...editProductDetails, price: e.target.value })}
                                        className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500/50 outline-none"
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Category Type</label>
                                    <select
                                        value={editProductDetails.type}
                                        onChange={(e) => setEditProductDetails({ ...editProductDetails, type: e.target.value, category: '' })}
                                        className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500/50 outline-none appearance-none bg-white font-bold"
                                        required
                                    >
                                        <option value="veg">Veg</option>
                                        <option value="non-veg">Non-Veg</option>
                                    </select>
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">SubCategory</label>
                                <select
                                    value={editProductDetails.category}
                                    onChange={(e) => setEditProductDetails({ ...editProductDetails, category: e.target.value })}
                                    className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500/50 outline-none appearance-none bg-white font-bold"
                                    required
                                >
                                    <option value="">Select SubCategory</option>
                                    {filteredCategoriesEdit.map(cat => (
                                        <option key={cat._id} value={cat._id}>{cat.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Dish Image</label>
                                <div className="flex flex-col gap-3">
                                    <input
                                        type="text"
                                        placeholder="Paste Image URL..."
                                        value={editProductDetails.image}
                                        onChange={(e) => setEditProductDetails({ ...editProductDetails, image: e.target.value })}
                                        className="w-full p-2 border rounded text-sm"
                                    />
                                    <div className="relative">
                                        <input
                                            type="file"
                                            onChange={(e) => uploadFileHandler(e, true)}
                                            className="hidden"
                                            id="edit-dish-image-upload"
                                            accept="image/*"
                                        />
                                        <label
                                            htmlFor="edit-dish-image-upload"
                                            className="flex items-center justify-center gap-2 w-full p-2 border-2 border-dashed border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 cursor-pointer transition-all text-sm font-bold text-gray-500"
                                        >
                                            {uploading ? (
                                                <div className="flex items-center gap-2">
                                                    <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                                                    Uploading...
                                                </div>
                                            ) : (
                                                <>
                                                    <Plus size={16} />
                                                    Upload New Photo
                                                </>
                                            )}
                                        </label>
                                    </div>
                                </div>
                                {editProductDetails.image && (
                                    <div className="flex items-center gap-4 mt-2 p-2 bg-gray-50 rounded-xl">
                                        <img
                                            src={editProductDetails.image.startsWith('http') ? editProductDetails.image : `http://localhost:5000${editProductDetails.image}`}
                                            alt="Preview"
                                            className="w-16 h-16 object-cover rounded-lg shadow-sm"
                                        />
                                        <p className="text-[10px] text-blue-600 font-bold break-all flex-1">
                                            ✓ Current Image: {editProductDetails.image}
                                        </p>
                                    </div>
                                )}
                            </div>
                            <div className="flex gap-4 pt-4 border-t">
                                <button
                                    type="button"
                                    onClick={() => setIsEditModalOpen(false)}
                                    className="flex-1 py-3 px-4 rounded-xl font-bold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-[2] py-3 px-4 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all font-black uppercase tracking-wider"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ReviewModal
                isOpen={reviewModalOpen}
                onClose={() => setReviewModalOpen(false)}
                productId={selectedProductId}
                onReviewAdded={fetchData}
                isReviewOnly={true}
            />
        </div>
    );
};

export default Menu;
