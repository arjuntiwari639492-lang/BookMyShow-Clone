import React from 'react';
import MovieSlider from './MovieSlider';

const PremiereBanner = ({ movies = [] }) => {
  return (
    <div className="bg-premier-800 py-10 my-8 shadow-inner">
      <div className="max-w-7xl mx-auto px-4 md:px-8 mb-4">
        {/* RuPay Promotional Banner Strip */}
        <div className="w-full rounded-xl overflow-hidden shadow-md mb-6 hidden sm:block">
          <img
            src="https://in.bmscdn.com/discovery-catalog/collections/tr:w-1440,h-120/premiere-rupay-banner-web-collection-202104230555.png"
            alt="Premiere RuPay Offer"
            className="w-full h-auto object-cover"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        </div>
      </div>

      <MovieSlider
        title="Premieres"
        subtitle="Brand new releases every Friday • Watch in cinema or stream at home"
        movies={movies}
        isDark={true}
      />
    </div>
  );
};

export default PremiereBanner;
