import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, Monitor } from 'lucide-react';
import SeatMatrix from '../components/booking/SeatMatrix';
import CheckoutModal from '../components/booking/CheckoutModal';
import Loader from '../components/common/Loader';
import { useBooking } from '../context/BookingContext';
import { api } from '../services/api';

const SeatSelectionPage = () => {
  const { showId } = useParams();
  const navigate = useNavigate();
  const { setSelectedShow, clearSeats } = useBooking();

  const [showData, setShowData] = useState(null);
  const [layout, setLayout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    clearSeats();

    const fetchSeatDetails = async () => {
      try {
        setLoading(true);
        const res = await api.getShowDetailsAndSeats(showId);
        setShowData(res.show);
        setLayout(res.seatLayout);
        setSelectedShow(res.show);
      } catch (err) {
        console.error('Failed to load seat layout:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSeatDetails();
  }, [showId]);

  if (loading) {
    return <Loader message="Loading cinema hall layout and reserved seats..." />;
  }

  if (!showData || !layout) {
    return (
      <div className="text-center py-24">
        <h2 className="text-2xl font-bold text-gray-800">Show Not Found</h2>
        <p className="text-sm text-gray-500 mt-2">Could not retrieve cinema seating layout.</p>
        <button
          onClick={() => navigate(-1)}
          className="mt-4 px-6 py-2.5 bg-brand-500 text-white font-bold rounded-lg text-sm"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="pb-24 bg-gray-100 min-h-screen">
      {/* Top Header */}
      <div className="bg-darkNav-900 text-white py-4 px-4 md:px-8 border-b border-gray-800 sticky top-14 z-20 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-black text-white">{showData.movie_title}</h1>
              <p className="text-xs text-gray-400">
                {showData.theater_name} • {showData.screen_name} ({showData.format})
              </p>
            </div>
          </div>

          <div className="text-right text-xs">
            <span className="font-bold text-white block">{showData.show_time}</span>
            <span className="text-gray-400">{showData.show_date}</span>
          </div>
        </div>
      </div>

      {/* Main Seat Layout */}
      <SeatMatrix
        layout={layout}
        show={showData}
        onProceed={() => setIsCheckoutOpen(true)}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        show={showData}
      />
    </div>
  );
};

export default SeatSelectionPage;
