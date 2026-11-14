import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Film, Coffee, Smartphone } from 'lucide-react';

const ShowtimePicker = ({
  movie,
  theaters = [],
  selectedDate,
  onDateChange,
  availableDates = [],
}) => {
  const navigate = useNavigate();

  const handleSelectShow = (showId) => {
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
            <h3 className="text-lg font-bold text-gray-900">Showtimes Coming Soon</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
              Advance bookings for this movie will open shortly. Please check back soon or browse other movies currently showing.
            </p>
            <button
              onClick={() => navigate('/')}
              className="mt-4 px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-lg text-xs transition"
            >
              Browse Other Movies
            </button>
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
                  {theater.shows.map((show) => (
                    <button
                      key={show.id}
                      onClick={() => handleSelectShow(show.id)}
                      className="group border border-gray-300 hover:border-brand-500 rounded-lg p-2.5 text-center min-w-[100px] transition hover:bg-brand-50/40"
                    >
                      <div className="text-xs font-bold text-emerald-600 group-hover:text-brand-600">
                        {show.show_time}
                      </div>
                      <div className="text-[10px] text-gray-500 font-semibold mt-0.5 uppercase">
                        {show.format}
                      </div>
                      <div className="text-[10px] text-gray-400 mt-0.5">
                        from ₹{show.price_classic}
                      </div>
                    </button>
                  ))}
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
