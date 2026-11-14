import React, { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Star, ChevronLeft, ChevronRight, Ticket } from 'lucide-react';

const MovieSlider = ({
  title,
  subtitle,
  movies = [],
  isDark = false,
  seeAllLink = '/',
}) => {
  const scrollRef = useRef(null);
  const navigate = useNavigate();

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollAmount = clientWidth * 0.8;
      scrollRef.current.scrollTo({
        left: direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  if (!movies || movies.length === 0) return null;

  return (
    <section className={`py-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={seeAllLink}
              className="text-xs font-semibold text-brand-500 hover:text-brand-600 mr-2 flex items-center"
            >
              See All &gt;
            </Link>
            <button
              onClick={() => scroll('left')}
              className={`p-1.5 rounded-full border transition ${
                isDark
                  ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700'
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'
              } shadow-sm`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => scroll('right')}
              className={`p-1.5 rounded-full border transition ${
                isDark
                  ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700'
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'
              } shadow-sm`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Horizontal Card Row */}
        <div
          ref={scrollRef}
          className="flex gap-4 md:gap-6 overflow-x-auto no-scrollbar scroll-smooth py-2"
        >
          {movies.map((movie) => (
            <div
              key={movie.id}
              className="flex-shrink-0 w-36 sm:w-44 md:w-52 group cursor-pointer"
              onClick={() => navigate(`/movie/${movie.id}`)}
            >
              {/* Poster Container */}
              <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden shadow-md group-hover:shadow-xl transition-all duration-300 transform group-hover:-translate-y-1 bg-gray-200">
                <img
                  src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                  alt={movie.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=500&q=80';
                  }}
                />

                {/* Rating Strip at Bottom of Poster */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/80 to-transparent p-2 pt-4 flex items-center justify-between text-white text-xs">
                  <span className="flex items-center gap-1 font-bold text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{movie.vote_average ? movie.vote_average.toFixed(1) : '8.0'}/10</span>
                  </span>
                  <span className="text-[10px] text-gray-300">
                    {movie.vote_count ? `${Math.round(movie.vote_count / 100) / 10}k votes` : '1k+'}
                  </span>
                </div>

                {/* Quick Hover Book Overlay */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-3">
                  <span className="bg-brand-500 text-white font-bold text-xs py-2 px-4 rounded-lg flex items-center gap-1.5 shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-transform">
                    <Ticket className="w-3.5 h-3.5" />
                    <span>Book Tickets</span>
                  </span>
                </div>
              </div>

              {/* Title & Metadata */}
              <div className="mt-2.5">
                <h3 className={`text-sm md:text-base font-bold truncate group-hover:text-brand-500 transition ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {movie.title}
                </h3>
                <p className={`text-xs truncate mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {movie.genres || 'Action / Drama'}
                </p>
                <p className={`text-[11px] truncate mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  {movie.languages || 'English, Hindi'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default MovieSlider;
