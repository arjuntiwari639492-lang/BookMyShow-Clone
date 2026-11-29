import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Film, MapPin, RefreshCw, AlertCircle } from 'lucide-react';
import ShowtimePicker from '../components/booking/ShowtimePicker';
import Loader from '../components/common/Loader';
import { useCity } from '../context/CityContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const ShowtimesPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedCity, setIsCityModalOpen } = useCity();
  const { isAuthenticated, setIsAuthModalOpen } = useAuth();

  const [movie, setMovie] = useState(null);
  const [theaters, setTheaters] = useState([]);
  const [allMoviesShows, setAllMoviesShows] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    // Use local date string in YYYY-MM-DD format
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fetchKey, setFetchKey] = useState(0); // used to trigger re-fetch on retry

  // Generate 7 calendar days starting from today
  const availableDates = [0, 1, 2, 3, 4, 5, 6].map((offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return {
      dateStr: `${year}-${month}-${day}`,
      dayName: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNumber: d.getDate(),
      monthName: d.toLocaleDateString('en-US', { month: 'short' }),
    };
  });

  const fetchShowtimes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      if (id) {
        // Single movie booking page
        const res = await api.getShowtimes(id, selectedCity, selectedDate);
        if (!res.success && !res.movie) {
          throw new Error(res.message || 'Failed to load showtimes');
        }
        setMovie(res.movie || null);
        setTheaters(res.theaters || []);
      } else {
        // All-movies showtimes page
        const [moviesRes, showsRes] = await Promise.all([
          api.getMovies(),
          api.getShows({ city: selectedCity, date: selectedDate }),
        ]);
        const moviesList = moviesRes.results || [];
        const showsList = showsRes.shows || [];

        const grouped = moviesList.map((m) => {
          const movieShows = showsList.filter((s) => String(s.movie_id) === String(m.id));
          const theaterMap = new Map();
          movieShows.forEach((s) => {
            if (!theaterMap.has(s.theater_id)) {
              theaterMap.set(s.theater_id, {
                id: s.theater_id,
                name: s.theater_name,
                city: s.theater_city,
                address: s.theater_address,
                shows: [],
              });
            }
            theaterMap.get(s.theater_id).shows.push(s);
          });
          return {
            movie: m,
            theaters: Array.from(theaterMap.values()),
          };
        });

        setAllMoviesShows(grouped);
      }
    } catch (err) {
      console.error('[ShowtimesPage] Failed to load showtimes:', err);
      setError(err.message || 'Failed to load showtimes. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [id, selectedCity, selectedDate, fetchKey]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchShowtimes();
  }, [fetchShowtimes]);

  const handleRetry = () => setFetchKey((k) => k + 1);

  if (loading) {
    return <Loader message={`Finding cinemas and showtimes in ${selectedCity}...`} />;
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-red-100 p-8 max-w-md w-full text-center shadow-sm">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-900 mb-1">Could Not Load Showtimes</h3>
          <p className="text-sm text-gray-500 mb-4">{error}</p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <button
              onClick={handleRetry}
              className="flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-lg text-sm transition"
            >
              <RefreshCw className="w-4 h-4" /> Retry
            </button>
            <button
              onClick={() => navigate(-1)}
              className="px-5 py-2.5 border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold rounded-lg text-sm transition"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // All-movies showtimes view when no specific movie :id is provided (/showtimes)
  if (!id) {
    return (
      <div className="pb-20 bg-gray-50 min-h-screen">
        <div className="bg-darkNav-900 text-white py-6 px-4 md:px-8 border-b border-gray-800">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/')}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition text-white"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl md:text-3xl font-black">All Movie Showtimes</h1>
                <p className="text-xs text-gray-300 mt-1">
                  Browse scheduled showtimes for every movie in CinePass
                </p>
              </div>
            </div>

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

        {/* Date Navigation Ribbon */}
        <div className="bg-white border-b border-gray-200 py-3 px-4 md:px-8 shadow-sm mb-6">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-2 hidden sm:inline">
                Select Date:
              </span>
              {availableDates.map((d) => {
                const isSelected = d.dateStr === selectedDate;
                return (
                  <button
                    key={d.dateStr}
                    onClick={() => setSelectedDate(d.dateStr)}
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
            <span className="hidden md:inline-block text-[11px] font-semibold text-gray-500 bg-gray-100 px-3 py-1.5 rounded-full whitespace-nowrap">
              Booking open up to 6 days prior
            </span>
          </div>
        </div>

        {/* Movies List with Showtimes */}
        <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-6">
          {allMoviesShows.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-sm">
              <Film className="w-12 h-12 text-brand-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-gray-900">No Movies Available</h3>
            </div>
          ) : (
            allMoviesShows.map(({ movie: m, theaters: movieTheaters }) => (
              <div key={m.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                  <div className="flex items-center gap-4">
                    <img
                      src={`https://image.tmdb.org/t/p/w185${m.poster_path}`}
                      alt={m.title}
                      onClick={() => navigate(`/movie/${m.id}`)}
                      className="w-14 h-20 object-cover rounded-lg shadow cursor-pointer flex-shrink-0"
                    />
                    <div>
                      <h2
                        onClick={() => navigate(`/movie/${m.id}`)}
                        className="text-lg font-black text-gray-900 hover:text-brand-600 cursor-pointer transition"
                      >
                        {m.title}
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {m.genres} • {m.runtime || 120} min
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate(`/movie/${m.id}/booking`)}
                    className="px-4 py-2 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold rounded-xl text-xs transition self-start sm:self-auto"
                  >
                    Full Showtimes →
                  </button>
                </div>

                {movieTheaters.length === 0 ? (
                  <p className="text-xs text-gray-500 py-2">
                    No shows scheduled in {selectedCity} on {selectedDate}.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {movieTheaters.map((theater) => (
                      <div key={theater.id} className="bg-gray-50 rounded-xl p-3.5 border border-gray-100">
                        <div className="mb-2.5">
                          <h3 className="text-sm font-bold text-gray-900">{theater.name}</h3>
                          <p className="text-[11px] text-gray-500">{theater.address}, {theater.city}</p>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          {theater.shows.map((show) => {
                            const total = show.total_seats || 72;
                            const available = show.available_seats ?? total;
                            const isSoldOut = available === 0;
                            return (
                              <button
                                key={show.id}
                                disabled={isSoldOut}
                                onClick={() => {
                                  if (!isAuthenticated) {
                                    setIsAuthModalOpen(true);
                                    return;
                                  }
                                  navigate(`/booking/seats/${show.id}`);
                                }}
                                className={`border rounded-xl px-3 py-2 text-left min-w-[130px] transition ${
                                  isSoldOut
                                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                                    : 'border-gray-300 bg-white hover:border-brand-500 hover:bg-brand-50/40'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-black text-emerald-600">{show.show_time}</span>
                                  <span className="text-[10px] font-bold text-gray-500 uppercase">{show.format}</span>
                                </div>
                                <div className="text-[10px] text-gray-500 truncate max-w-[125px] mt-0.5">
                                  {show.screen_name}
                                </div>
                                <div className="flex items-center justify-between text-[10px] mt-1 pt-1 border-t border-gray-100">
                                  <span className="font-bold text-gray-700">₹{show.ticket_price || show.price_classic}</span>
                                  <span className={isSoldOut ? 'text-red-500 font-semibold' : 'text-emerald-600 font-semibold'}>
                                    {isSoldOut ? 'Sold Out' : `${available}/${total}`}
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
            ))
          )}
        </div>
      </div>
    );
  }

  // Single-movie booking page (/movie/:id/booking)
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
        selectedCity={selectedCity}
        onChangeCity={() => setIsCityModalOpen(true)}
        onRetry={handleRetry}
      />
    </div>
  );
};

export default ShowtimesPage;
