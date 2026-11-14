import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Film, MapPin } from 'lucide-react';
import ShowtimePicker from '../components/booking/ShowtimePicker';
import Loader from '../components/common/Loader';
import { useCity } from '../context/CityContext';
import { api } from '../services/api';

const ShowtimesPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedCity, setIsCityModalOpen } = useCity();

  const [movie, setMovie] = useState(null);
  const [theaters, setTheaters] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);

  // Generate 4 calendar days starting from today
  const availableDates = [0, 1, 2, 3].map((offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return {
      dateStr: d.toISOString().split('T')[0],
      dayName: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNumber: d.getDate(),
      monthName: d.toLocaleDateString('en-US', { month: 'short' }),
    };
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const fetchShowtimes = async () => {
      try {
        setLoading(true);
        const res = await api.getShowtimes(id, selectedCity, selectedDate);
        setMovie(res.movie);
        setTheaters(res.theaters || []);
      } catch (err) {
        console.error('Failed to load showtimes:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchShowtimes();
  }, [id, selectedCity, selectedDate]);

  if (loading) {
    return <Loader message={`Finding cinemas and showtimes in ${selectedCity}...`} />;
  }

  return (
    <div className="pb-20 bg-gray-50 min-h-screen">
      {/* Top Breadcrumb & Movie Banner Header */}
      <div className="bg-darkNav-900 text-white py-6 px-4 md:px-8 border-b border-gray-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(`/movie/${id}`)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div>
              <h1 className="text-xl md:text-3xl font-black">{movie?.title}</h1>
              <div className="flex items-center gap-3 text-xs text-gray-300 mt-1">
                <span>{movie?.genres}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{movie?.runtime} min</span>
                </span>
              </div>
            </div>
          </div>

          {/* City Pill */}
          <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg text-xs">
            <MapPin className="w-4 h-4 text-brand-500" />
            <span>Showing in <strong>{selectedCity}</strong></span>
            <button
              onClick={() => setIsCityModalOpen(true)}
              className="text-brand-400 font-bold ml-1 hover:underline"
            >
              Change
            </button>
          </div>
        </div>
      </div>

      {/* Showtime Picker Ribbon & Theaters List */}
      <ShowtimePicker
        movie={movie}
        theaters={theaters}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        availableDates={availableDates}
      />
    </div>
  );
};

export default ShowtimesPage;
