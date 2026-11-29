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
import AdminRoute from './routes/AdminRoute';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminShowsPage from './pages/admin/AdminShowsPage';
import AdminTheatersPage from './pages/admin/AdminTheatersPage';
import AdminSeatManagementPage from './pages/admin/AdminSeatManagementPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';

function App() {
  return (
    <AuthProvider>
      <CityProvider>
        <BookingProvider>
          <MainLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/showtimes" element={<ShowtimesPage />} />
              <Route path="/movie/:id" element={<MovieDetailPage />} />
              <Route path="/movie/:id/booking" element={<ShowtimesPage />} />
              <Route path="/booking/seats/:showId" element={<SeatSelectionPage />} />
              <Route path="/booking/ticket/:ref" element={<TicketPage />} />
              <Route path="/plays" element={<PlaysPage />} />
              <Route path="/my-bookings" element={<MyBookingsPage />} />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminLayout />
                  </AdminRoute>
                }
              >
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="shows" element={<AdminShowsPage />} />
                <Route path="theaters" element={<AdminTheatersPage />} />
                <Route path="seats" element={<AdminSeatManagementPage />} />
                <Route path="bookings" element={<AdminBookingsPage />} />
                <Route path="payments" element={<AdminPaymentsPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </MainLayout>
        </BookingProvider>
      </CityProvider>
    </AuthProvider>
  );
}

export default App;
