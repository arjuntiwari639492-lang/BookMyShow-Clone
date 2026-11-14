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

  demoLogin: () => request('/auth/demo-login', {
    method: 'POST',
  }),

  getMe: () => request('/auth/me'),
};

export default api;
