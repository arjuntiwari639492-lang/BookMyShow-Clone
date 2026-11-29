const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

function getHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('cinepass_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    ...options,
    headers: {
      ...getHeaders(),
      ...(options.headers || {}),
    },
  };

  try {
    const res = await fetch(url, config);
    let data;
    try {
      data = await res.json();
    } catch {
      data = { message: `Server response error (${res.status} ${res.statusText || 'Error'}). Please ensure the backend server is running.` };
    }
    if (!res.ok) {
      throw new Error(data.message || `API error: ${res.statusText}`);
    }
    return data;
  } catch (err) {
    console.error(`[API Request Error] ${endpoint}:`, err);
    throw err;
  }
}

export const api = {
  // Movies
  getMovies: (category = '', search = '') => {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (search) params.append('search', search);
    return request(`/movies?${params.toString()}`);
  },

  getHeroBanners: () => request('/movies/hero-banners'),

  getMovieById: (id) => request(`/movies/${id}`),

  getMovieCast: (id) => request(`/movies/${id}/cast`),

  getSimilarMovies: (id) => request(`/movies/${id}/similar`),

  // Theaters & Shows
  getCities: () => request('/theaters/cities'),

  getShowtimes: (movieId, city, date) => {
    const params = new URLSearchParams({ city });
    if (date) params.append('date', date);
    return request(`/theaters/movie/${movieId}/showtimes?${params.toString()}`);
  },

  getShowDetailsAndSeats: (showId) => request(`/theaters/shows/${showId}`),

  getShows: (params = {}) => request(`/shows?${new URLSearchParams(params).toString()}`),
  getShowById: (id) => request(`/shows/${id}`),
  getUpcomingShowsByMovie: (movieId, params = {}) =>
    request(`/shows/movie/${movieId}?${new URLSearchParams(params).toString()}`),
  getShowsByDate: (date, params = {}) =>
    request(`/shows/date/${date}?${new URLSearchParams(params).toString()}`),

  // Bookings
  createBooking: (bookingData) => request('/bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData),
  }),

  getBookingByRef: (ref) => request(`/bookings/${ref}`),

  getUserBookings: () => request('/bookings/my-bookings'),

  cancelBooking: (id) => request(`/bookings/${id}/cancel`, {
    method: 'PATCH',
  }),

  // Events & Plays
  getEvents: (category = '', city = '') => {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (city) params.append('city', city);
    return request(`/events?${params.toString()}`);
  },

  getEventById: (id) => request(`/events/${id}`),

  // Reviews
  getReviews: (movieId) => request(`/reviews/movie/${movieId}`),

  submitReview: (movieId, reviewData) => request(`/reviews/movie/${movieId}`, {
    method: 'POST',
    body: JSON.stringify(reviewData),
  }),

  // Auth
  register: (userData) => request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  }),

  login: (credentials) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  }),

  getMe: () => request('/auth/me'),

  // Admin Management API
  getAdminDashboard: () => request('/admin/dashboard'),
  getAdminShows: (params = {}) => request(`/admin/shows?${new URLSearchParams(params).toString()}`),
  createAdminShow: (data) => request('/admin/shows', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateAdminShow: (id, data) => request(`/admin/shows/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteAdminShow: (id) => request(`/admin/shows/${id}`, {
    method: 'DELETE',
  }),
  cancelAdminShow: (id) => request(`/admin/shows/${id}/cancel`, {
    method: 'PATCH',
  }),
  generateAdminSchedule: (data) => request('/admin/shows/generate', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  regenerateAdminSchedule: (data) => request('/admin/shows/regenerate', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  getAdminTheaters: () => request('/admin/theaters'),
  createAdminTheater: (data) => request('/admin/theaters', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateAdminTheater: (id, data) => request(`/admin/theaters/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteAdminTheater: (id) => request(`/admin/theaters/${id}`, {
    method: 'DELETE',
  }),
  getAdminTheaterScreens: (theaterId) => request(`/admin/theaters/${theaterId}/screens`),
  createAdminScreen: (theaterId, data) => request(`/admin/theaters/${theaterId}/screens`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  getAdminShowSeats: (showId) => request(`/admin/shows/${showId}/seats`),
  blockAdminSeats: (showId, data) => request(`/admin/shows/${showId}/seats/block`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  releaseAdminSeats: (showId, data) => request(`/admin/shows/${showId}/seats/release`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  getAdminBookings: (params = {}) => request(`/admin/bookings?${new URLSearchParams(params).toString()}`),
  cancelAdminBooking: (id) => request(`/admin/bookings/${id}/cancel`, {
    method: 'PATCH',
  }),
  getAdminPayments: () => request('/admin/payments'),
  getAdminLogs: () => request('/admin/logs'),
};

export default api;
