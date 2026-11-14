import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const CityContext = createContext(null);

export const popularCities = [
  { name: 'Mumbai', icon: '🏙️' },
  { name: 'Delhi-NCR', icon: '🏛️' },
  { name: 'Bengaluru', icon: '🌳' },
  { name: 'Hyderabad', icon: '🏰' },
  { name: 'Chennai', icon: '🏖️' },
  { name: 'Kolkata', icon: '🌉' },
  { name: 'Pune', icon: '⛰️' },
];

export const CityProvider = ({ children }) => {
  const [selectedCity, setSelectedCity] = useState(
    localStorage.getItem('cinepass_city') || 'Mumbai'
  );
  const [cities, setCities] = useState([]);
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);

  useEffect(() => {
    const fetchCities = async () => {
      try {
        const res = await api.getCities();
        if (res.cities && res.cities.length > 0) {
          setCities(res.cities);
        } else {
          setCities(popularCities.map(c => c.name));
        }
      } catch (err) {
        console.warn('Failed to load cities from API, using defaults:', err);
        setCities(popularCities.map(c => c.name));
      }
    };
    fetchCities();
  }, []);

  const changeCity = (newCity) => {
    setSelectedCity(newCity);
    localStorage.setItem('cinepass_city', newCity);
    setIsCityModalOpen(false);
  };

  return (
    <CityContext.Provider
      value={{
        selectedCity,
        cities,
        isCityModalOpen,
        setIsCityModalOpen,
        changeCity,
      }}
    >
      {children}
    </CityContext.Provider>
  );
};

export const useCity = () => {
  const context = useContext(CityContext);
  if (!context) {
    throw new Error('useCity must be used within a CityProvider');
  }
  return context;
};
