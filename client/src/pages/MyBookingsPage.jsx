import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket, Calendar, MapPin, Eye, XCircle, AlertCircle } from 'lucide-react';
import Loader from '../components/common/Loader';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const MyBookingsPage = () => {
  const { isAuthenticated, setIsAuthModalOpen } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    const fetchUserBookings = async () => {
      try {
        setLoading(true);
        const res = await api.getUserBookings();
        setBookings(res.bookings || []);
      } catch (err) {
        console.error('Failed to load user bookings:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUserBookings();
  }, [isAuthenticated]);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking? This will release your reserved seats.')) {
      return;
    }

    try {
      await api.cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, booking_status: 'CANCELLED' } : b))
      );
      alert('Booking cancelled successfully.');
    } catch (err) {
      alert(err.message || 'Failed to cancel booking.');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-brand-50 text-brand-500 flex items-center justify-center mb-4">
          <Ticket className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Sign In to View Your Bookings</h2>
        <p className="text-xs text-gray-500 max-w-sm mt-1 mb-6">
          Log in with your CinePass account or use 1-click Demo Login to view past tickets and manage reservations.
        </p>
        <button
          onClick={() => setIsAuthModalOpen(true)}
          className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs transition shadow-md"
        >
          Sign In / Demo Login
        </button>
      </div>
    );
  }

  if (loading) {
    return <Loader message="Retrieving your digital ticket vault..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 md:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-black text-gray-900">My Bookings & M-Tickets</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Your active and past cinema reservations and event passes
          </p>
        </div>

        {bookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-3">
            <Ticket className="w-12 h-12 text-gray-300 mx-auto" />
            <h3 className="text-base font-bold text-gray-800">No Bookings Yet</h3>
            <p className="text-xs text-gray-500">You haven't booked any movies or live events yet.</p>
            <Link
              to="/"
              className="inline-block mt-2 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs transition"
            >
              Browse Movies Now
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => {
              const isCancelled = b.booking_status === 'CANCELLED';
              return (
                <div
                  key={b.id}
                  className={`bg-white rounded-2xl border p-5 shadow-sm transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isCancelled ? 'border-gray-200 opacity-70 bg-gray-50' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex gap-4 items-center">
                    <img
                      src={`https://image.tmdb.org/t/p/w154${b.poster_path}`}
                      alt={b.movie_title}
                      className="w-14 h-20 object-cover rounded-xl shadow-sm flex-shrink-0"
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/100x150?text=Poster'; }}
                    />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-gray-900">{b.movie_title}</h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            isCancelled
                              ? 'bg-red-100 text-red-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {b.booking_status}
                        </span>
                      </div>

                      <p className="text-xs text-gray-600">
                        {b.theater_name} • {b.screen_name} ({b.format})
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 pt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          <span>{b.show_date} at {b.show_time}</span>
                        </span>
                        <span>•</span>
                        <span>Seats: <strong className="text-gray-800">{Array.isArray(b.seats) ? b.seats.join(', ') : b.seat_numbers}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center md:flex-col items-end justify-between border-t md:border-t-0 pt-3 md:pt-0 gap-2">
                    <span className="text-sm font-black text-gray-900">₹{b.total_amount}</span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate(`/booking/ticket/${b.booking_reference}`)}
                        className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-lg text-xs transition flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Ticket</span>
                      </button>

                      {!isCancelled && (
                        <button
                          onClick={() => handleCancel(b.id)}
                          className="px-3 py-1.5 text-red-600 hover:bg-red-50 font-semibold rounded-lg text-xs transition"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookingsPage;
