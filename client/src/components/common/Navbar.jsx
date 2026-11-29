import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, ChevronDown, User, LogOut, Ticket, Menu, X, Film, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCity } from '../../context/CityContext';
import { api } from '../../services/api';

const Navbar = () => {
  const { user, isAuthenticated, logout, setIsAuthModalOpen } = useAuth();
  const { selectedCity, setIsCityModalOpen } = useCity();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const searchRef = useRef(null);
  const userMenuRef = useRef(null);

  // Live search debounced
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await api.getMovies('', searchQuery.trim());
        setSearchResults(res.results || []);
        setShowSearchResults(true);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchResults(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectMovie = (id) => {
    setShowSearchResults(false);
    setSearchQuery('');
    navigate(`/movie/${id}`);
  };

  return (
    <header className="sticky top-0 z-40 w-full shadow-md">
      {/* Top Main Navbar */}
      <div className="bg-darkNav-800 text-white px-4 md:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Logo & Search Bar */}
          <div className="flex items-center gap-6 flex-1 max-w-2xl">
            <Link to="/" className="flex items-center gap-2 flex-shrink-0 group">
              <div className="w-9 h-9 rounded-lg bg-brand-500 flex items-center justify-center text-white shadow-md group-hover:bg-brand-600 transition">
                <Film className="w-5 h-5" />
              </div>
              <span className="text-xl font-black tracking-tight text-white flex items-center">
                Cine<span className="text-brand-500">Pass</span>
              </span>
            </Link>

            {/* Search Input Box */}
            <div ref={searchRef} className="relative flex-1 hidden sm:block">
              <div className="flex items-center bg-white rounded-md px-3 py-1.5 text-gray-800">
                <Search className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Search for Movies, Events, Plays, Sports and Activities"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => { if (searchResults.length > 0) setShowSearchResults(true); }}
                  className="w-full text-xs md:text-sm bg-transparent outline-none placeholder-gray-400"
                />
                {isSearching && (
                  <div className="w-4 h-4 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"></div>
                )}
              </div>

              {/* Live Search Auto-Suggest Dropdown */}
              {showSearchResults && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-lg shadow-2xl border border-gray-100 overflow-hidden z-50 text-gray-900 max-h-80 overflow-y-auto">
                  {searchResults.length === 0 ? (
                    <div className="p-4 text-center text-xs text-gray-500">
                      No matching movies found for "{searchQuery}"
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {searchResults.map((m) => (
                        <div
                          key={m.id}
                          onClick={() => handleSelectMovie(m.id)}
                          className="flex items-center gap-3 p-2.5 hover:bg-gray-50 cursor-pointer transition"
                        >
                          <img
                            src={`https://image.tmdb.org/t/p/w92${m.poster_path}`}
                            alt={m.title}
                            className="w-10 h-14 object-cover rounded shadow-sm flex-shrink-0"
                            onError={(e) => { e.target.src = 'https://via.placeholder.com/92x138?text=Poster'; }}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-800 truncate">{m.title}</p>
                            <p className="text-xs text-gray-500 truncate">{m.genres} • {m.languages}</p>
                            <p className="text-xs text-brand-600 font-semibold mt-0.5">★ {m.vote_average.toFixed(1)} / 10</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Controls: City Selector & Auth */}
          <div className="flex items-center gap-4">
            {/* City Selector */}
            <button
              onClick={() => setIsCityModalOpen(true)}
              className="flex items-center gap-1.5 text-xs md:text-sm font-medium text-gray-200 hover:text-white transition px-2 py-1 rounded hover:bg-white/5"
            >
              <MapPin className="w-4 h-4 text-brand-500" />
              <span>{selectedCity}</span>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            </button>

            {/* Auth Button or User Menu */}
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {user?.role === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    className="flex items-center gap-1.5 bg-brand-500 hover:bg-brand-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-md hover:shadow-lg transition"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Admin Portal</span>
                  </Link>
                )}

                <div ref={userMenuRef} className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg text-xs md:text-sm font-semibold transition"
                  >
                    <div className="w-6 h-6 rounded-full bg-brand-500 text-white flex items-center justify-center text-xs font-bold">
                      {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <span className="hidden md:inline truncate max-w-[120px]">
                      Hi, {user?.name?.split(' ')[0]}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-50 text-gray-800 animate-scale-up">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-gray-900 truncate">{user?.name}</p>
                          {user?.role === 'admin' && (
                            <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded">ADMIN</span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
                      </div>

                      {user?.role === 'admin' && (
                        <Link
                          to="/admin/dashboard"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-brand-600 hover:bg-brand-50 transition border-b border-gray-100"
                        >
                          <Shield className="w-4 h-4 text-brand-500" />
                          <span>Admin Control Center</span>
                        </Link>
                      )}

                      <Link
                        to="/my-bookings"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-brand-50 hover:text-brand-600 transition"
                      >
                        <Ticket className="w-4 h-4 text-brand-500" />
                        <span>My Bookings & Tickets</span>
                      </Link>

                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition border-t border-gray-100 mt-1"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <button
                onClick={() => setIsAuthModalOpen(true)}
                className="bg-brand-500 hover:bg-brand-600 text-white px-4 py-1.5 rounded-md text-xs md:text-sm font-semibold shadow-sm transition active:scale-95"
              >
                Sign In
              </button>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-1.5 text-gray-300 hover:text-white rounded md:hidden"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Input */}
        <div className="mt-2.5 sm:hidden">
          <div className="flex items-center bg-white rounded-md px-3 py-1.5 text-gray-800">
            <Search className="w-4 h-4 text-gray-400 mr-2" />
            <input
              type="text"
              placeholder="Search movies, events, plays..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-transparent outline-none placeholder-gray-400"
            />
          </div>
        </div>
      </div>

      {/* Sub Navigation Bar (Desktop) */}
      <div className="bg-subnav text-gray-300 text-xs py-2.5 px-4 md:px-8 hidden md:block border-t border-gray-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6 font-medium">
            <Link to="/" className="hover:text-white transition">Movies</Link>
            <Link to="/" className="hover:text-white transition">Stream</Link>
            <Link to="/plays" className="hover:text-white transition">Events & Plays</Link>
            <Link to="/plays" className="hover:text-white transition">Sports</Link>
            <Link to="/plays" className="hover:text-white transition">Activities</Link>
          </div>
          <div className="flex items-center gap-5 text-gray-400">
            <span className="hover:text-white cursor-pointer transition">Offers</span>
            <span className="hover:text-white cursor-pointer transition">Gift Cards</span>
            <Link to="/my-bookings" className="hover:text-white cursor-pointer transition">
              My Orders
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="bg-darkNav-900 text-gray-200 px-4 py-3 md:hidden border-t border-gray-800">
          <div className="flex flex-col gap-3 text-sm py-2">
            <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-white font-medium">
              Movies
            </Link>
            <Link to="/plays" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-white font-medium">
              Events & Plays
            </Link>
            <Link to="/my-bookings" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-white font-medium">
              My Bookings
            </Link>
            <div className="border-t border-gray-800 pt-2 flex items-center justify-between">
              <span className="text-xs text-gray-400">Current City: {selectedCity}</span>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsCityModalOpen(true);
                }}
                className="text-xs text-brand-500 font-bold"
              >
                Change
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
