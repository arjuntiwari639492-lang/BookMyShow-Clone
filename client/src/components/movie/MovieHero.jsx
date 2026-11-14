import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Clock, Calendar, Film, Play, Share2 } from 'lucide-react';

const MovieHero = ({ movie, onRent, onBuy }) => {
  const navigate = useNavigate();

  if (!movie) return null;

  const genres = movie.genres
    ? movie.genres.map((g) => (typeof g === 'object' ? g.name : g)).join(', ')
    : 'Drama, Action';

  const languages = movie.languages || (movie.languages_list ? movie.languages_list.join(', ') : 'Hindi, English');

  return (
    <div className="relative w-full bg-darkNav-900 text-white overflow-hidden">
      {/* Background Backdrop with Gradient Overlay */}
      <div className="absolute inset-0 z-0">
        <img
          src={`https://image.tmdb.org/t/p/original${movie.backdrop_path}`}
          alt={movie.title}
          className="w-full h-full object-cover object-center filter blur-sm scale-105 opacity-30"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=80';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-darkNav-900 via-darkNav-900/90 to-darkNav-900/70"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-darkNav-900 via-transparent to-transparent"></div>
      </div>

      {/* Hero Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-14">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-10">
          {/* Movie Poster */}
          <div className="w-56 sm:w-64 md:w-72 flex-shrink-0 rounded-2xl overflow-hidden shadow-2xl border border-white/10 group relative">
            <img
              src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
              alt={movie.title}
              className="w-full h-auto object-cover"
              onError={(e) => {
                e.target.src = 'https://via.placeholder.com/300x450?text=Poster';
              }}
            />
            <div className="absolute bottom-0 inset-x-0 bg-black/80 py-1.5 text-center text-xs font-semibold text-gray-200">
              In Cinemas Now
            </div>
          </div>

          {/* Details Column */}
          <div className="flex-1 text-center md:text-left space-y-4 max-w-3xl">
            {/* Title */}
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
              {movie.title}
            </h1>

            {/* Rating Card */}
            <div className="inline-flex items-center gap-3 bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10">
              <div className="flex items-center gap-1.5 font-black text-amber-400 text-lg">
                <Star className="w-5 h-5 fill-amber-400" />
                <span>{movie.vote_average ? movie.vote_average.toFixed(1) : '8.2'}/10</span>
              </div>
              <div className="h-6 w-px bg-white/20"></div>
              <div className="text-left text-xs">
                <p className="font-bold text-white">{movie.vote_count || 1200} Votes</p>
                <p className="text-gray-300">Audience approval score</p>
              </div>
            </div>

            {/* Formats & Languages */}
            <div className="space-y-1.5 text-xs sm:text-sm text-gray-200">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                <span className="px-2.5 py-0.5 rounded bg-white/20 text-white font-medium text-xs">2D</span>
                <span className="px-2.5 py-0.5 rounded bg-white/20 text-white font-medium text-xs">IMAX 2D</span>
                <span className="px-2.5 py-0.5 rounded bg-white/20 text-white font-medium text-xs">3D</span>
                <span className="text-gray-300 font-medium ml-1">Languages: {languages}</span>
              </div>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-gray-300 pt-1">
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4 text-gray-400" />
                  <span>{movie.runtime} min</span>
                </span>
                <span>•</span>
                <span>{genres}</span>
                <span>•</span>
                <span>{movie.release_date}</span>
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-4">
              {/* Primary Book Tickets Button */}
              <button
                onClick={() => navigate(`/movie/${movie.id}/booking`)}
                className="bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-bold px-8 py-3 rounded-xl text-sm transition shadow-lg shadow-brand-500/40 flex items-center gap-2"
              >
                <Film className="w-4 h-4" />
                <span>Book Cinema Tickets</span>
              </button>

              {/* Rent Button */}
              <button
                onClick={onRent}
                className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-5 py-3 rounded-xl text-sm transition active:scale-95"
              >
                Rent ₹ {movie.rent_price || 149}
              </button>

              {/* Buy Button */}
              <button
                onClick={onBuy}
                className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-5 py-3 rounded-xl text-sm transition active:scale-95"
              >
                Buy ₹ {movie.buy_price || 599}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieHero;
