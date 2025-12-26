import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { ChefHat, ArrowRight } from 'lucide-react';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { register } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const res = await register(name, email, password);
        if (res.success) {
            navigate('/');
        } else {
            setError(res.message);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-white md:bg-gray-50 font-sans">
            <div className="flex w-full max-w-5xl bg-white rounded-3xl overflow-hidden shadow-2xl h-[650px]">

                {/* Visual Side */}
                <div className="hidden md:flex w-1/2 bg-cover bg-center relative order-2" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1555396273-367ea4eb4db5?ixlib=rb-4.0.3&auto=format&fit=crop&w=2074&q=80")' }}>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                    <div className="absolute bottom-0 left-0 p-12 text-white text-left z-10">
                        <ChefHat size={48} className="mb-4 text-brand-red" />
                        <h1 className="text-4xl font-extrabold mb-2 tracking-tight">Join the Network</h1>
                        <p className="text-lg opacity-90 font-light">Empower your kitchen with world-class tools.</p>
                    </div>
                </div>

                {/* Form Side */}
                <div className="w-full md:w-1/2 p-8 md:p-16 flex flex-col justify-center order-1">
                    <div className="text-center md:text-left mb-10">
                        <h2 className="text-3xl font-bold text-gray-800 mb-2">Create Account</h2>
                        <p className="text-gray-500">Sign up to get started.</p>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border-l-4 border-brand-red text-red-700 text-sm rounded-r">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-gray-700 text-sm font-bold mb-2 ml-1">Full Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full px-6 py-4 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand-orange/50 focus:bg-white transition-all text-gray-700"
                                placeholder="John Doe"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 text-sm font-bold mb-2 ml-1">Email Address</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-6 py-4 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand-orange/50 focus:bg-white transition-all text-gray-700"
                                placeholder="name@example.com"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 text-sm font-bold mb-2 ml-1">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-6 py-4 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand-orange/50 focus:bg-white transition-all text-gray-700"
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        <button type="submit" className="w-full bg-brand-orange text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-brand-orange/30 hover:bg-orange-600 hover:shadow-orange-600/40 transition-all transform active:scale-95 flex items-center justify-center gap-2 group">
                            Create Account <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                    </form>

                    <div className="mt-6 p-4 bg-blue-50 border-l-4 border-blue-500 rounded-r">
                        <p className="text-sm text-blue-800 italic">
                            <strong>Note:</strong> Staff, Kitchen, and Admin accounts are managed by administrators. Please contact your manager if you need internal access.
                        </p>
                    </div>

                    <div className="mt-8 text-center text-gray-600 text-sm">
                        Already have an account? <Link to="/login" className="text-brand-orange font-bold hover:underline">Log in</Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
