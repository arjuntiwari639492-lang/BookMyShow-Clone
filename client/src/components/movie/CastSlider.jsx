import React from 'react';

const CastSlider = ({ cast = [] }) => {
  if (!cast || cast.length === 0) return null;

  return (
    <div className="my-8">
      <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4">
        Cast & Crew
      </h2>
      <div className="flex gap-6 overflow-x-auto no-scrollbar py-2">
        {cast.map((person) => (
          <div key={person.id} className="flex-shrink-0 flex flex-col items-center text-center w-28">
            <div className="w-24 h-24 rounded-full overflow-hidden shadow-md bg-gray-200 mb-2 border-2 border-transparent hover:border-brand-500 transition">
              <img
                src={
                  person.profile_path
                    ? `https://image.tmdb.org/t/p/w185${person.profile_path}`
                    : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
                }
                alt={person.original_name}
                className="w-full h-full object-cover object-top"
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80';
                }}
              />
            </div>
            <h4 className="text-xs font-bold text-gray-800 line-clamp-1">{person.original_name}</h4>
            <p className="text-[11px] text-gray-500 line-clamp-1">{person.character}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CastSlider;
