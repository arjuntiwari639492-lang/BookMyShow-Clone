import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Film, Coffee, Smartphone, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ShowtimePicker = ({
  movie,
  theaters = [],
  selectedDate,
  onDateChange,
  availableDates = [],
  selectedCity = '',
  onChangeCity,
  onRetry,
}) => {
  const navigate = useNavigate();
  const { isAuthenticated, setIsAuthModalOpen } = useAuth();

  const handleSelectShow = (showId) => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    navigate(`/booking/seats/${showId}`);
  };

  return (
    <div className="space-y-6">
      {/* Date Navigation Ribbon */}
      <div className="bg-white border-b border-gray-200 py-3 px-4 md:px-8 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center gap-3 overflow-x-auto no-scrollbar">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-2 hidden sm:inline">
            Select Date:
          </span>
          {availableDates.map((d) => {
            const isSelected = d.dateStr === selectedDate;
            return (
              <button
                key={d.dateStr}
                onClick={() => onDateChange(d.dateStr)}
                className={`flex flex-col items-center justify-center min-w-[70px] py-2 px-3 rounded-xl border text-center transition ${
                  isSelected
                    ? 'bg-brand-500 border-brand-500 text-white shadow-md'
                    : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 hover:border-gray-300'
                }`}
              >
                <span className={`text-[10px] font-bold uppercase ${isSelected ? 'text-white/80' : 'text-gray-400'}`}>
                  {d.dayName}
                </span>
                <span className="text-base font-black leading-tight">{d.dayNumber}</span>
                <span className={`text-[10px] ${isSelected ? 'text-white/90' : 'text-gray-500'}`}>
                  {d.monthName}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Theaters List */}
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        {theaters.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-sm">
            <Film className="w-12 h-12 text-brand-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-gray-900">No Shows in {selectedCity}</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
              No showtimes found for <strong>{movie?.title || 'this movie'}</strong> in{' '}
              <strong>{selectedCity}</strong> on <strong>{selectedDate}</strong>.
              Try a different date or city.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center mt-4">
              {onChangeCity && (
                <button
                  onClick={onChangeCity}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-lg text-xs transition"
                >
                  <MapPin className="w-4 h-4" /> Change City
                </button>
              )}
              {onRetry && (
                <button
                  onClick={onRetry}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold rounded-lg text-xs transition"
                >
                  <RefreshCw className="w-4 h-4" /> Refresh
                </button>
              )}
              <button
                onClick={() => navigate('/')}
                className="px-5 py-2.5 border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold rounded-lg text-xs transition"
              >
                Browse Other Movies
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {theaters.map((theater) => (
              <div
                key={theater.id}
                className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition"
              >
                {/* Theater Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-2">
                  <div>
                    <h3 className="text-base font-bold text-gray-900 flex items-center gap-1.5">
                      <span>{theater.name}</span>
                    </h3>
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      <span>{theater.address}, {theater.city}</span>
                    </p>
                  </div>

                  {/* Amenities Badges */}
                  <div className="flex items-center gap-3 text-[11px] text-gray-500">
                    <span className="flex items-center gap-1 text-emerald-600 font-medium">
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>M-Ticket</span>
                    </span>
                    <span className="flex items-center gap-1 text-amber-600 font-medium">
                      <Coffee className="w-3.5 h-3.5" />
                      <span>F&B Available</span>
                    </span>
                  </div>
                </div>

                {/* Showtimes Row */}
                <div className="pt-4 flex flex-wrap gap-3">
                  {theater.shows.map((show) => {
                    const total = show.total_seats || 72;
                    const available = show.available_seats ?? total;
                    const isSoldOut = available === 0;
                    const isFillingFast = !isSoldOut && available <= Math.floor(total * 0.25);

                    return (
                      <button
                        key={show.id}
                        disabled={isSoldOut}
                        onClick={() => handleSelectShow(show.id)}
                        className={`group border rounded-xl p-3 text-left min-w-[148px] transition ${
                          isSoldOut
                            ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'border-gray-300 hover:border-brand-500 hover:bg-brand-50/40 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-xs font-black ${isSoldOut ? 'text-gray-400' : 'text-emerald-600 group-hover:text-brand-600'}`}>
                            {show.show_time}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 font-bold uppercase">
                            {show.format}
                          </span>
                        </div>
                        {show.end_time && (
                          <div className="text-[10px] text-gray-400 mt-0.5">
                            Ends {show.end_time}
                          </div>
                        )}
                        <div className="text-[10px] text-gray-500 font-medium mt-1 truncate max-w-[140px]">
                          {show.screen_name}
                        </div>
                        <div className="flex items-center justify-between mt-1.5 pt-1 border-t border-gray-100 text-[10px]">
                          <span className="font-bold text-gray-700">₹{show.ticket_price || show.price_classic}</span>
                          <span className={`font-semibold ${
                            isSoldOut
                              ? 'text-red-500'
                              : isFillingFast
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                          }`}>
                            {isSoldOut ? 'Sold Out' : isFillingFast ? `${available} left!` : `${available}/${total}`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ShowtimePicker;
