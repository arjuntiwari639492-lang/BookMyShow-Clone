import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, MapPin, Tag, CheckCircle, Ticket, X } from 'lucide-react';
import Loader from '../components/common/Loader';
import { api } from '../services/api';

const categories = [
  'All',
  'Theatre & Plays',
  'Stand-up Comedy',
  'Music Shows',
  'Workshops',
  'Kids Zone',
];

const PlaysPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Booking modal for events
  const [bookingEvent, setBookingEvent] = useState(null);
  const [passCount, setPassCount] = useState(1);
  const [bookedSuccess, setBookedSuccess] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const fetchEvents = async () => {
      try {
        setLoading(true);
        const catQuery = selectedCategory === 'All' ? '' : selectedCategory;
        const res = await api.getEvents(catQuery);
        setEvents(res.events || []);
      } catch (err) {
        console.error('Failed to load events:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [selectedCategory]);

  const handleCategoryClick = (cat) => {
    setSelectedCategory(cat);
    if (cat === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams);
  };

  const handleConfirmPass = () => {
    setBookedSuccess(true);
    setTimeout(() => {
      setBookedSuccess(false);
      setBookingEvent(null);
      setPassCount(1);
    }, 2500);
  };

  return (
    <div className="pb-20 bg-gray-50 min-h-screen">
      {/* Page Header */}
      <div className="bg-darkNav-900 text-white py-10 px-4 md:px-8">
        <div className="max-w-7xl mx-auto space-y-2">
          <span className="text-brand-500 font-bold text-xs uppercase tracking-wider">
            Live Experiences & Culture
          </span>
          <h1 className="text-2xl sm:text-4xl font-black">
            Plays, Concerts & Comedy Shows
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 max-w-2xl">
            Book premium passes for award-winning theatre productions, live arena gigs, stand-up comedy specials, and weekend creative workshops.
          </p>
        </div>
      </div>

      {/* Categories Filter Ribbon */}
      <div className="bg-white border-b border-gray-200 sticky top-14 z-20 shadow-sm py-3 px-4 md:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => handleCategoryClick(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  isSelected
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Events Grid */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        {loading ? (
          <Loader message="Fetching curated shows and event dates..." />
        ) : events.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-800">No Events in this Category</h3>
            <p className="text-xs text-gray-500 mt-1">Try selecting "All" to browse all available shows.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((evt) => (
              <div
                key={evt.id}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col group"
              >
                <div className="relative aspect-[16/10] bg-gray-100 overflow-hidden">
                  <img
                    src={evt.image_url}
                    alt={evt.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80';
                    }}
                  />
                  <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                    {evt.category}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-brand-600 transition leading-snug">
                      {evt.title}
                    </h3>
                    <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                      {evt.description}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-gray-100 text-xs text-gray-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-brand-500" />
                      <span>{evt.event_date}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      <span>{evt.venue}, {evt.city}</span>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-gray-400 uppercase font-bold">Pass Price</span>
                      <p className="text-base font-black text-gray-900">₹{evt.price}</p>
                    </div>

                    <button
                      onClick={() => setBookingEvent(evt)}
                      className="bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition shadow-sm"
                    >
                      Book Pass
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Event Pass Booking Modal */}
      {bookingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-up p-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">Event Pass Reservation</h3>
              <button
                onClick={() => setBookingEvent(null)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookedSuccess ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h4 className="text-lg font-bold text-gray-900">Event Pass Confirmed!</h4>
                <p className="text-xs text-gray-600">
                  {passCount} pass(es) reserved for <span className="font-bold">{bookingEvent.title}</span>.
                </p>
              </div>
            ) : (
              <div className="py-4 space-y-4">
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">{bookingEvent.title}</h4>
                  <p className="text-xs text-gray-500">{bookingEvent.venue}, {bookingEvent.city}</p>
                  <p className="text-xs text-brand-600 font-semibold mt-0.5">{bookingEvent.event_date}</p>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200">
                  <span className="text-xs font-semibold text-gray-700">Number of Passes</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPassCount(Math.max(1, passCount - 1))}
                      className="w-7 h-7 rounded bg-white border border-gray-300 font-bold text-xs"
                    >
                      -
                    </button>
                    <span className="text-sm font-black">{passCount}</span>
                    <button
                      type="button"
                      onClick={() => setPassCount(Math.min(10, passCount + 1))}
                      className="w-7 h-7 rounded bg-white border border-gray-300 font-bold text-xs"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2">
                  <span className="font-bold text-gray-700">Total Amount:</span>
                  <span className="text-base font-black text-brand-600">₹{bookingEvent.price * passCount}</span>
                </div>

                <button
                  onClick={handleConfirmPass}
                  className="w-full py-3 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs transition shadow-md"
                >
                  Pay ₹{bookingEvent.price * passCount} & Get Pass
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PlaysPage;
