import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, Clock, MapPin, Ticket } from 'lucide-react';
import MovieHero from '../components/movie/MovieHero';
import CastSlider from '../components/movie/CastSlider';
import OffersSection from '../components/movie/OffersSection';
import RentBuyModal from '../components/movie/RentBuyModal';
import ReviewsSection from '../components/movie/ReviewsSection';
import MovieSlider from '../components/home/MovieSlider';
import Loader from '../components/common/Loader';
import { useCity } from '../context/CityContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const MovieDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedCity } = useCity();
  const { isAuthenticated, setIsAuthModalOpen } = useAuth();

  const [movie, setMovie] = useState(null);
  const [cast, setCast] = useState([]);
  const [similarMovies, setSimilarMovies] = useState([]);
  const [upcomingShows, setUpcomingShows] = useState([]);
  const [availableDates, setAvailableDates] = useState([]);
  const [selectedShowDate, setSelectedShowDate] = useState('');
  const [loading, setLoading] = useState(true);

  // Rent / Buy Modal State
  const [rentBuyModalOpen, setRentBuyModalOpen] = useState(false);
  const [rentBuyMode, setRentBuyMode] = useState('Rent');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const fetchMovieData = async () => {
      try {
        setLoading(true);
        const [movieRes, castRes, similarRes, showsRes] = await Promise.all([
          api.getMovieById(id),
          api.getMovieCast(id),
          api.getSimilarMovies(id),
          api.getUpcomingShowsByMovie(id, { city: selectedCity }).catch(() => ({ shows: [], availableDates: [] })),
        ]);

        setMovie(movieRes.movie);
        setCast(castRes.cast || movieRes.movie.cast || []);
        setSimilarMovies(similarRes.results || []);
        const maxBookDate = new Date();
        maxBookDate.setDate(maxBookDate.getDate() + 6);
        const maxBookDateStr = `${maxBookDate.getFullYear()}-${String(maxBookDate.getMonth() + 1).padStart(2, '0')}-${String(maxBookDate.getDate()).padStart(2, '0')}`;
        const bookableShows = (showsRes.shows || []).filter((s) => s.show_date <= maxBookDateStr);
        setUpcomingShows(bookableShows);
        const dates = (showsRes.availableDates || []).filter((d) => d <= maxBookDateStr);
        setAvailableDates(dates);
        setSelectedShowDate(dates[0] || '');
      } catch (err) {
        console.error('Error fetching movie details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMovieData();
  }, [id, selectedCity]);

  if (loading) {
    return <Loader message="Fetching movie details, cast, and showtimes..." />;
  }

  if (!movie) {
    return (
      <div className="text-center py-24">
        <h2 className="text-2xl font-bold text-gray-800">Movie Not Found</h2>
        <p className="text-sm text-gray-500 mt-2">The requested movie could not be located.</p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 px-6 py-2.5 bg-brand-500 text-white font-bold rounded-lg text-sm"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const handleOpenRent = () => {
    setRentBuyMode('Rent');
    setRentBuyModalOpen(true);
  };

  const handleOpenBuy = () => {
    setRentBuyMode('Buy');
    setRentBuyModalOpen(true);
  };

  return (
    <div className="pb-16 bg-white">
      {/* 1. Movie Hero Header */}
      <MovieHero
        movie={movie}
        onRent={handleOpenRent}
        onBuy={handleOpenBuy}
      />

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left 2 Cols: Synopsis, Offers, Cast, Reviews */}
          <div className="lg:col-span-2 space-y-6">
            {/* About the Movie */}
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">
                About the Movie
              </h2>
              <p className="text-sm text-gray-700 leading-relaxed">
                {movie.overview}
              </p>
            </div>

            <hr className="border-gray-200" />

            {/* Upcoming Showtimes Quick Picker */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-brand-500" />
                    <span>Upcoming Showtimes in {selectedCity}</span>
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Pick a date and tap any showtime to select your seats.
                  </p>
                </div>
                <button
                  onClick={() => navigate(`/movie/${movie.id}/booking`)}
                  className="text-xs font-bold text-brand-600 hover:text-brand-700 hover:underline self-start sm:self-auto"
                >
                  View All Cinemas & Filters →
                </button>
              </div>

              {availableDates.length === 0 ? (
                <div className="p-5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-600">
                  No scheduled shows found in {selectedCity} yet. Check other cities or browse all cinemas.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {availableDates.slice(0, 7).map((dStr) => {
                      const dObj = new Date(`${dStr}T00:00:00`);
                      const label = dObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                      const isActive = dStr === selectedShowDate;
                      return (
                        <button
                          key={dStr}
                          onClick={() => setSelectedShowDate(dStr)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border whitespace-nowrap transition ${
                            isActive
                              ? 'bg-brand-500 border-brand-500 text-white shadow-sm'
                              : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {upcomingShows
                      .filter((s) => s.show_date === selectedShowDate)
                      .slice(0, 8)
                      .map((show) => {
                        const isSoldOut = show.available_seats === 0;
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
                            className={`text-left p-3.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                              isSoldOut
                                ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                                : 'bg-white border-gray-200 hover:border-brand-500 hover:bg-brand-50/30 shadow-sm'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-gray-900 truncate">{show.theater_name}</p>
                              <p className="text-[11px] text-gray-500 truncate">
                                {show.screen_name} • {show.format}
                              </p>
                              <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-gray-400" />
                                <span>
                                  {show.show_time}
                                  {show.end_time ? ` - ${show.end_time}` : ''}
                                </span>
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-black text-xs">
                                ₹{show.ticket_price || show.price_classic}
                              </span>
                              <p className="text-[10px] text-gray-500 mt-1">
                                {isSoldOut ? 'Sold Out' : `${show.available_seats} seats left`}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>

            <hr className="border-gray-200" />

            {/* Applicable Offers */}
            <OffersSection />

            <hr className="border-gray-200" />

            {/* Cast & Crew */}
            <CastSlider cast={cast} />

            <hr className="border-gray-200" />

            {/* User Reviews */}
            <ReviewsSection movieId={movie.id} initialReviews={movie.reviews} />
          </div>

          {/* Right Column: Cinema Booking Promotion Card */}
          <div className="space-y-6">
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 shadow-sm sticky top-24">
              <h3 className="text-lg font-black text-gray-900">Experience in Theaters</h3>
              <p className="text-xs text-gray-600 mt-1">
                Select your preferred cinema, screen format, and interactive seat layout for the ultimate cinematic experience.
              </p>

              <div className="my-4 p-3 bg-brand-50 rounded-xl border border-brand-200">
                <span className="text-[11px] font-bold text-brand-700 uppercase tracking-wide">
                  Now Showing In
                </span>
                <p className="text-sm font-black text-brand-900 mt-0.5">
                  IMAX 3D, Dolby Atmos & 4DX
                </p>
              </div>

              <button
                onClick={() => navigate(`/movie/${movie.id}/booking`)}
                className="w-full py-3 bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-black rounded-xl text-sm transition shadow-lg shadow-brand-500/30"
              >
                Check Showtimes & Book
              </button>
            </div>
          </div>
        </div>

        {/* Similar Movies / BMS Xclusive */}
        {similarMovies.length > 0 && (
          <div className="mt-12 pt-8 border-t border-gray-200">
            <MovieSlider
              title="You Might Also Like"
              subtitle="Films similar in genre and audience acclaim"
              movies={similarMovies}
            />
          </div>
        )}
      </div>

      {/* Rent / Buy Payment Modal */}
      <RentBuyModal
        isOpen={rentBuyModalOpen}
        onClose={() => setRentBuyModalOpen(false)}
        mode={rentBuyMode}
        price={rentBuyMode === 'Rent' ? (movie.rent_price || 149) : (movie.buy_price || 599)}
        movieTitle={movie.title}
      />
    </div>
  );
};

export default MovieDetailPage;
