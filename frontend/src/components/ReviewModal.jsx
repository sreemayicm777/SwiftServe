import React, { useState, useEffect } from 'react';
import { Star, X, MessageSquare, StarHalf, PlusCircle } from 'lucide-react';
import api from '../api/axios';
import toast from 'react-hot-toast';

const ReviewModal = ({ productId, isOpen, onClose, onReviewAdded, isReviewOnly = false }) => {
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(false);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (isOpen && productId) {
            fetchProductReviews();
        }
    }, [isOpen, productId]);

    const fetchProductReviews = async () => {
        setLoading(true);
        try {
            const { data } = await api.get(`/products/${productId}`);
            setProduct(data);
        } catch (error) {
            console.error("Error fetching reviews:", error);
            toast.error("Failed to load reviews");
        }
        setLoading(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.post(`/products/${productId}/reviews`, { rating, comment });
            toast.success("Review submitted! Thank you.");
            setComment('');
            setRating(5);
            fetchProductReviews();
            if (onReviewAdded) onReviewAdded();
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to submit review");
        }
        setSubmitting(false);
    };

    if (!isOpen) return null;

    const renderStars = (num, interactive = false) => {
        return (
            <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                        key={i}
                        size={interactive ? 32 : 16}
                        className={`${i <= num ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} ${interactive ? 'cursor-pointer hover:scale-110 transition-transform' : ''}`}
                        onClick={() => interactive && setRating(i)}
                    />
                ))}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className={`bg-white rounded-[32px] w-full max-w-2xl shadow-2xl overflow-hidden animate-scale-in flex flex-col max-h-[90vh]`}>
                {/* Header */}
                <div className="p-6 border-b flex justify-between items-center bg-gray-50">
                    <div>
                        <h2 className="text-2xl font-black text-gray-900">{product?.name || 'Dish Reviews'}</h2>
                        {product && (
                            <div className="flex items-center gap-2 mt-1">
                                {renderStars(Math.round(product.rating))}
                                <span className="text-sm font-bold text-gray-500">
                                    {product.rating.toFixed(1)} ({product.numReviews} reviews)
                                </span>
                            </div>
                        )}
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-400">
                        <X size={24} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    {loading ? (
                        <div className="flex justify-center p-10">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red"></div>
                        </div>
                    ) : (
                        <div className="space-y-8">
                            {/* Review Form */}
                            {!isReviewOnly && (
                                <div className="bg-brand-red/5 p-6 rounded-[24px] border border-brand-red/10">
                                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                                        <PlusCircle size={20} className="text-brand-red" /> Write a Review
                                    </h3>
                                    <form onSubmit={handleSubmit} className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Rating</label>
                                            {renderStars(rating, true)}
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Comment</label>
                                            <textarea
                                                value={comment}
                                                onChange={(e) => setComment(e.target.value)}
                                                placeholder="What did you like about this dish?"
                                                className="w-full p-4 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-brand-red/20 outline-none min-h-[100px] text-gray-700"
                                                required
                                            />
                                        </div>
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="w-full bg-brand-red text-white py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-red-600 transition-all active:scale-95 disabled:opacity-50"
                                        >
                                            {submitting ? 'Submitting...' : 'Post Review'}
                                        </button>
                                    </form>
                                </div>
                            )}

                            {/* Reviews List */}
                            <div className="space-y-6">
                                <h3 className="font-bold text-gray-800 uppercase tracking-widest text-sm border-b pb-2">Customer Feedback</h3>
                                {product?.reviews?.length === 0 ? (
                                    <div className="text-center py-10 text-gray-400">
                                        <MessageSquare size={48} className="mx-auto mb-4 opacity-20" />
                                        <p>No reviews yet. Be the first to share your experience!</p>
                                    </div>
                                ) : (
                                    product?.reviews?.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map((review, idx) => (
                                        <div key={idx} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <h4 className="font-bold text-gray-800">{review.name}</h4>
                                                    <div className="flex items-center gap-2">
                                                        {renderStars(review.rating)}
                                                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                                                            {new Date(review.createdAt).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            <p className="text-gray-600 leading-relaxed text-sm">{review.comment}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ReviewModal;
