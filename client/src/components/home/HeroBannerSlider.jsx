import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Play, Star, Calendar, Clock } from 'lucide-react';

const HeroBannerSlider = ({ banners = [] }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [banners.length]);

  if (!banners || banners.length === 0) return null;

  const current = banners[currentIndex] || {};

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? banners.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % banners.length);
  };

  const backdropUrl = current.backdrop_path
    ? (current.backdrop_path.startsWith('http')
        ? current.backdrop_path
        : `https://image.tmdb.org/t/p/original${current.backdrop_path}`)
    : 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=80';

  const ratingDisplay = typeof current.vote_average === 'number'
    ? current.vote_average.toFixed(1)
    : '7.5';

  return (
    <div className="relative w-full bg-darkNav-900 overflow-hidden group">
      {/* Background Backdrop Image with Gradient Vignette */}
      <div className="relative h-[280px] sm:h-[380px] md:h-[460px] w-full">
        <img
          src={backdropUrl}
          alt={current.title || 'Movie Banner'}
          className="w-full h-full object-cover object-center brightness-50 transition-all duration-700 ease-out"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=80';
          }}
        />

        {/* Ambient Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-darkNav-900 via-darkNav-900/40 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-darkNav-900 via-darkNav-900/60 to-transparent"></div>

        {/* Hero Content Information */}
        <div className="absolute inset-0 max-w-7xl mx-auto px-6 md:px-12 flex items-center">
          <div className="max-w-2xl text-white space-y-3 md:space-y-4">
            {/* Tag Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/90 text-white text-xs font-bold tracking-wide uppercase shadow-lg">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>Trending Blockbuster</span>
            </div>

            {/* Title */}
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight drop-shadow-md">
              {current.title}
            </h1>

            {/* Meta Row: Rating, Runtime, Release */}
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-gray-300">
              <span className="flex items-center gap-1 font-bold text-amber-400">
                <Star className="w-4 h-4 fill-amber-400" />
                <span>{ratingDisplay} / 10</span>
                <span className="text-gray-400 font-normal">
                  ({current.vote_count ? `${current.vote_count} votes` : 'Popular'})
                </span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{current.runtime || 135} min</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>{current.release_date || 'In Cinemas'}</span>
              </span>
            </div>

            {/* Overview / Synopsis */}
            <p className="text-xs sm:text-sm text-gray-300 line-clamp-2 md:line-clamp-3 leading-relaxed drop-shadow">
              {current.overview}
            </p>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => navigate(`/movie/${current.id}`)}
                className="bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-bold px-6 py-2.5 rounded-lg text-xs sm:text-sm transition shadow-lg shadow-brand-500/30"
              >
                Book Tickets Now
              </button>

              <button
                onClick={() => navigate(`/movie/${current.id}`)}
                className="flex items-center gap-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white font-medium px-4 py-2.5 rounded-lg text-xs sm:text-sm transition"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Details & Trailer</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={handlePrev}
        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/40 text-white hover:bg-brand-500 transition opacity-0 group-hover:opacity-100 hidden sm:block"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>

      <button
        onClick={handleNext}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/40 text-white hover:bg-brand-500 transition opacity-0 group-hover:opacity-100 hidden sm:block"
      >
        <ChevronRight className="w-6 h-6" />
      </button>

      {/* Slide Indicators */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
        {banners.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentIndex(index)}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              index === currentIndex ? 'w-6 bg-brand-500' : 'w-2 bg-white/40 hover:bg-white/70'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export default HeroBannerSlider;
