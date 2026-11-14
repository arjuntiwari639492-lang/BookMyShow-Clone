import React, { useState } from 'react';
import { X, Search, MapPin } from 'lucide-react';
import { useCity, popularCities } from '../../context/CityContext';

const CityModal = () => {
  const { isCityModalOpen, setIsCityModalOpen, selectedCity, changeCity, cities } = useCity();
  const [searchTerm, setSearchTerm] = useState('');

  if (!isCityModalOpen) return null;

  const allCitiesList = Array.from(new Set([...popularCities.map(c => c.name), ...cities]));
  const filteredCities = allCitiesList.filter(c =>
    c.toLowerCase().includes(searchTerm.toLowerCase().trim())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand-500" />
            <h2 className="text-lg font-bold text-gray-800">Select Your City</h2>
          </div>
          <button
            onClick={() => setIsCityModalOpen(false)}
            className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input */}
        <div className="p-6 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search for your city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
              autoFocus
            />
          </div>
        </div>

        {/* Popular Cities */}
        <div className="p-6 pt-3">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">
            Popular Cities
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {popularCities.map((city) => {
              const isSelected = selectedCity.toLowerCase() === city.name.toLowerCase();
              return (
                <button
                  key={city.name}
                  onClick={() => changeCity(city.name)}
                  className={`flex flex-col items-center justify-center p-3 rounded-lg border text-sm font-medium transition ${
                    isSelected
                      ? 'border-brand-500 bg-brand-50 text-brand-600 font-bold shadow-sm'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <span className="text-2xl mb-1">{city.icon}</span>
                  <span>{city.name}</span>
                </button>
              );
            })}
          </div>

          {/* Other Filtered Cities */}
          {searchTerm && (
            <div className="mt-4 border-t pt-4">
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Matching Cities
              </h4>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                {filteredCities.map((cityName) => (
                  <button
                    key={cityName}
                    onClick={() => changeCity(cityName)}
                    className="px-3 py-1.5 bg-gray-100 hover:bg-brand-50 hover:text-brand-600 rounded-full text-xs font-medium text-gray-700 transition"
                  >
                    {cityName}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-gray-50 text-center text-xs text-gray-500 border-t border-gray-100">
          Showing movies and showtimes curated for <span className="font-bold text-gray-700">{selectedCity}</span>
        </div>
      </div>
    </div>
  );
};

export default CityModal;
