import React, { useState } from 'react';
import { Star, MessageSquare, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

const ReviewsSection = ({ movieId, initialReviews = [] }) => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState(initialReviews);
  const [rating, setRating] = useState(9);
  const [comment, setComment] = useState('');
  const [authorName, setAuthorName] = useState(user ? user.name : '');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;

    setSubmitting(true);
    setSuccessMsg('');
    try {
      const res = await api.submitReview(movieId, {
        rating: Number(rating),
        comment: comment.trim(),
        userName: authorName.trim() || 'Movie Fan',
      });

      if (res.review) {
        setReviews([res.review, ...reviews]);
        setComment('');
        setSuccessMsg('Your review has been published!');
      }
    } catch (err) {
      console.error('Failed to submit review:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="my-10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-brand-500" />
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">
            User Reviews & Ratings ({reviews.length})
          </h2>
        </div>
      </div>

      {/* Write a Review Box */}
      <form onSubmit={handleReviewSubmit} className="bg-gray-50 border border-gray-200 rounded-xl p-4 md:p-5 mb-6">
        <h3 className="text-sm font-bold text-gray-800 mb-2">Write Your Thoughts on the Movie</h3>

        {successMsg && (
          <div className="mb-3 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg font-medium">
            {successMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 mb-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Your Name</label>
            <input
              type="text"
              placeholder="e.g. Rahul Verma"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Your Rating (out of 10)</label>
            <div className="flex items-center gap-1">
              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500 font-bold text-amber-600"
              >
                {[10, 9.5, 9, 8.5, 8, 7.5, 7, 6, 5, 4, 3].map((val) => (
                  <option key={val} value={val}>★ {val} / 10</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mb-3">
          <textarea
            required
            rows={2}
            placeholder="Share your thoughts about the performance, direction, music, or plot..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full p-3 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-bold px-4 py-2 rounded-lg text-xs transition flex items-center gap-1.5 shadow-sm"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{submitting ? 'Posting...' : 'Post Review'}</span>
        </button>
      </form>

      {/* Reviews List */}
      <div className="space-y-3">
        {reviews.length === 0 ? (
          <p className="text-xs text-gray-500 py-4">No reviews yet. Be the first to share your opinion!</p>
        ) : (
          reviews.map((rev) => (
            <div key={rev.id} className="p-4 bg-white border border-gray-100 rounded-xl shadow-sm">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-brand-50 text-brand-600 font-bold flex items-center justify-center text-xs">
                    {rev.user_name ? rev.user_name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-gray-900">{rev.user_name}</h4>
                    <span className="text-[10px] text-gray-400">Verified CinePass Reviewer</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded text-amber-700 text-xs font-bold">
                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  <span>{rev.rating} / 10</span>
                </div>
              </div>
              <p className="text-xs text-gray-700 leading-relaxed pl-9">{rev.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ReviewsSection;
