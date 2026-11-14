import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { BookingProvider } from './context/BookingContext';
import MainLayout from './layouts/MainLayout';

import HomePage from './pages/HomePage';
import MovieDetailPage from './pages/MovieDetailPage';
import ShowtimesPage from './pages/ShowtimesPage';
import SeatSelectionPage from './pages/SeatSelectionPage';
import TicketPage from './pages/TicketPage';
import PlaysPage from './pages/PlaysPage';
import MyBookingsPage from './pages/MyBookingsPage';
import NotFoundPage from './pages/NotFoundPage';

function App() {
  return (
    <AuthProvider>
      <CityProvider>
        <BookingProvider>
          <MainLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/movie/:id" element={<MovieDetailPage />} />
              <Route path="/movie/:id/booking" element={<ShowtimesPage />} />
              <Route path="/booking/seats/:showId" element={<SeatSelectionPage />} />
              <Route path="/booking/ticket/:ref" element={<TicketPage />} />
              <Route path="/plays" element={<PlaysPage />} />
              <Route path="/my-bookings" element={<MyBookingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </MainLayout>
        </BookingProvider>
      </CityProvider>
    </AuthProvider>
  );
}

export default App;
