import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Plus,
  Search,
  Trash2,
  Edit2,
  Armchair,
  AlertTriangle,
  X,
  CheckCircle2,
  Clock,
  Film,
  Building2,
  Sparkles,
  RefreshCw,
  Ban
} from 'lucide-react';
import { api } from '../../services/api';

const AdminShowsPage = () => {
  const [shows, setShows] = useState([]);
  const [movies, setMovies] = useState([]);
  const [theaters, setTheaters] = useState([]);
  const [screens, setScreens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Search & Filter state
  const [search, setSearch] = useState('');
  const [selectedTheaterId, setSelectedTheaterId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingShowId, setEditingShowId] = useState(null);
  const [modalConflictError, setModalConflictError] = useState('');
  const [modalSubmitting, setModalSubmitting] = useState(false);

  // Auto-Scheduler State
  const [schedStartDate, setSchedStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [schedDays, setSchedDays] = useState(7);
  const [schedSeed, setSchedSeed] = useState('');
  const [schedRunning, setSchedRunning] = useState(false);
  const [schedReport, setSchedReport] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    movie_id: '',
    theater_id: '',
    screen_id: '',
    show_date: new Date().toISOString().split('T')[0],
    show_time: '10:00 AM',
    format: '2D',
    price_classic: 150,
    price_premium: 250,
    price_vip: 400,
  });

  const fetchShows = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (selectedTheaterId) params.theaterId = selectedTheaterId;
      if (selectedDate) params.date = selectedDate;

      const res = await api.getAdminShows(params);
      setShows(res.shows || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch shows.');
    } finally {
      setLoading(false);
    }
  };

  const loadInitialData = async () => {
    try {
      const [moviesRes, theatersRes] = await Promise.all([
        api.getMovies(),
        api.getAdminTheaters(),
      ]);
      setMovies(moviesRes.results || []);
      setTheaters(theatersRes.theaters || []);
    } catch (err) {
      console.error('Error loading metadata:', err);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    fetchShows();
  }, [search, selectedTheaterId, selectedDate]);

  // When theater selected in modal, load its screens
  useEffect(() => {
    if (formData.theater_id) {
      api.getAdminTheaterScreens(formData.theater_id)
        .then(res => {
          setScreens(res.screens || []);
          if (res.screens?.length > 0 && !formData.screen_id) {
            setFormData(prev => ({ ...prev, screen_id: res.screens[0].id }));
          }
        })
        .catch(err => console.error('Error fetching screens:', err));
    } else {
      setScreens([]);
    }
  }, [formData.theater_id]);

  const handleOpenAddModal = () => {
    setIsEditing(false);
    setEditingShowId(null);
    setModalConflictError('');
    setFormData({
      movie_id: movies[0]?.id || '',
      theater_id: theaters[0]?.id || '',
      screen_id: '',
      show_date: new Date().toISOString().split('T')[0],
      show_time: '10:00 AM',
      format: '2D',
      price_classic: 150,
      price_premium: 250,
      price_vip: 400,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = async (show) => {
    setIsEditing(true);
    setEditingShowId(show.id);
    setModalConflictError('');

    // Load screens for that theater first
    try {
      const scrRes = await api.getAdminTheaterScreens(show.theater_id);
      setScreens(scrRes.screens || []);
    } catch (e) {
      // ignore
    }

    setFormData({
      movie_id: show.movie_id,
      theater_id: show.theater_id,
      screen_id: show.screen_id,
      show_date: show.show_date,
      show_time: show.show_time,
      format: show.format,
      price_classic: show.price_classic,
      price_premium: show.price_premium,
      price_vip: show.price_vip,
    });
    setIsModalOpen(true);
  };

  const handleSubmitModal = async (e) => {
    e.preventDefault();
    setModalConflictError('');
    setModalSubmitting(true);

    try {
      if (isEditing) {
        await api.updateAdminShow(editingShowId, formData);
        setSuccessMsg('Show updated successfully!');
      } else {
        await api.createAdminShow(formData);
        setSuccessMsg('New show scheduled successfully!');
      }
      setIsModalOpen(false);
      fetchShows();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setModalConflictError(err.message || 'Failed to save show schedule.');
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleDeleteShow = async (showId) => {
    if (!window.confirm('Are you sure you want to delete this showtime? Active bookings must be cancelled first.')) {
      return;
    }
    try {
      await api.deleteAdminShow(showId);
      setSuccessMsg('Show deleted successfully.');
      fetchShows();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      alert(`Deletion blocked: ${err.message}`);
    }
  };

  const handleCancelShow = async (showId) => {
    if (!window.confirm('Cancel this show? Existing bookings will remain in records, and no new bookings will be allowed.')) {
      return;
    }
    try {
      await api.cancelAdminShow(showId);
      setSuccessMsg('Show marked as CANCELLED.');
      fetchShows();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to cancel show.');
    }
  };

  const handleGenerateSchedule = async () => {
    setSchedRunning(true);
    setError('');
    setSuccessMsg('');
    setSchedReport(null);
    try {
      const res = await api.generateAdminSchedule({
        startDate: schedStartDate,
        days: Number(schedDays),
        seed: schedSeed.trim() || null,
      });
      setSchedReport({ mode: 'generate', ...res });
      setSuccessMsg(res.message);
      fetchShows();
    } catch (err) {
      setError(err.message || 'Failed to generate schedule.');
    } finally {
      setSchedRunning(false);
    }
  };

  const handleRegenerateSchedule = async () => {
    if (!window.confirm(`Regenerate unbooked future shows for ${schedDays} day(s) starting ${schedStartDate}? Shows with confirmed bookings will be preserved.`)) {
      return;
    }
    setSchedRunning(true);
    setError('');
    setSuccessMsg('');
    setSchedReport(null);
    try {
      const res = await api.regenerateAdminSchedule({
        startDate: schedStartDate,
        days: Number(schedDays),
        seed: schedSeed.trim() || null,
      });
      setSchedReport({ mode: 'regenerate', ...res });
      setSuccessMsg(res.message);
      fetchShows();
    } catch (err) {
      setError(err.message || 'Failed to regenerate schedule.');
    } finally {
      setSchedRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Movie Shows & Showtime Scheduler</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Configure theater schedules with automatic collision detection and pricing tiers.
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule New Show</span>
        </button>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2 animate-scale-up">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Automatic Show Scheduler Control Panel */}
      <div className="bg-gradient-to-br from-brand-50 via-white to-brand-50 p-5 rounded-2xl border border-brand-100 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-black text-gray-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>Automatic Constraint-Based Show Scheduler</span>
            </h2>
            <p className="text-[11px] text-gray-600 mt-0.5">
              Operating Hours: 09:00 AM – 11:30 PM • 15m Intermission • 20m Cleaning Buffer • Preserves Booked Shows
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="date"
              value={schedStartDate}
              onChange={(e) => setSchedStartDate(e.target.value)}
              className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-brand-500"
            />
            <select
              value={schedDays}
              onChange={(e) => setSchedDays(Number(e.target.value))}
              className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-brand-500 font-semibold"
            >
              <option value={1}>1 Day (Single Date)</option>
              <option value={7}>Next 7 Days</option>
              <option value={30}>Next 30 Days</option>
            </select>
            <input
              type="text"
              placeholder="Optional seed (e.g. demo-1)"
              value={schedSeed}
              onChange={(e) => setSchedSeed(e.target.value)}
              className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-brand-500 w-44"
            />
            <button
              type="button"
              disabled={schedRunning}
              onClick={handleGenerateSchedule}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{schedRunning ? 'Scheduling...' : 'Generate Schedule'}</span>
            </button>
            <button
              type="button"
              disabled={schedRunning}
              onClick={handleRegenerateSchedule}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${schedRunning ? 'animate-spin' : ''}`} />
              <span>Regenerate Eligible</span>
            </button>
          </div>
        </div>

        {/* Scheduling Statistics & Warnings */}
        {schedReport && (
          <div className="bg-white/90 border border-brand-100 rounded-xl p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-bold text-gray-800">
                Range: <span className="text-brand-600">{schedReport.startDate} ({schedReport.days}d)</span>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                Generated: {schedReport.totalGenerated} show(s)
              </span>
              {schedReport.mode === 'regenerate' && (
                <>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold">
                    Preserved Booked: {schedReport.preservedBookedShows}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 font-bold">
                    Replaced Unbooked: {schedReport.removedUnbookedShows}
                  </span>
                </>
              )}
            </div>
            {schedReport.warnings && schedReport.warnings.length > 0 && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800 space-y-1 max-h-28 overflow-y-auto">
                <p className="font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Scheduler Notices ({schedReport.warnings.length}):</span>
                </p>
                {schedReport.warnings.slice(0, 5).map((w, idx) => (
                  <p key={idx}>• {w}</p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by movie title or theater..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-brand-500 focus:bg-white transition"
          />
        </div>

        {/* Theater Filter */}
        <select
          value={selectedTheaterId}
          onChange={(e) => setSelectedTheaterId(e.target.value)}
          className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-brand-500 transition"
        >
          <option value="">All Theaters</option>
          {theaters.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.city})
            </option>
          ))}
        </select>

        {/* Date Filter */}
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-brand-500 transition"
        />

        {(search || selectedTheaterId || selectedDate) && (
          <button
            onClick={() => {
              setSearch('');
              setSelectedTheaterId('');
              setSelectedDate('');
            }}
            className="px-3 py-2 text-xs text-brand-500 hover:text-brand-700 font-semibold transition"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Shows Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500 text-xs">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading show schedules...
          </div>
        ) : shows.length === 0 ? (
          <div className="p-12 text-center text-gray-500 text-xs">
            No shows match your filter criteria. Click "Schedule New Show" above to add one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold uppercase tracking-wider border-b border-gray-100">
                <tr>
                  <th className="py-3 px-4">Movie</th>
                  <th className="py-3 px-4">Theater & Screen</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Format</th>
                  <th className="py-3 px-4">Pricing</th>
                  <th className="py-3 px-4">Seat Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {shows.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50/70 transition">
                    <td className="py-3.5 px-4 font-semibold text-gray-900">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={s.poster_path}
                          alt={s.movie_title}
                          className="w-8 h-11 object-cover rounded shadow-sm flex-shrink-0"
                        />
                        <div>
                          <p className="font-bold text-gray-900">{s.movie_title}</p>
                          <p className="text-[11px] text-gray-500">{s.movie_runtime || 120} mins</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-gray-900">{s.theater_name}</p>
                      <p className="text-[11px] text-gray-500">{s.screen_name} • {s.theater_city}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-gray-900">{s.show_date}</p>
                      <p className="text-[11px] text-brand-500 font-bold">
                        {s.show_time}{s.end_time ? ` → ${s.end_time}` : ''}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          s.status === 'CANCELLED' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {s.status || 'SCHEDULED'}
                        </span>
                        {s.is_auto_generated === 1 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-brand-600">
                            AUTO
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-600 font-bold text-[10px]">
                        {s.format}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-gray-700">
                      <span className="text-[11px]">C: ₹{s.price_classic}</span> |{' '}
                      <span className="text-[11px]">P: ₹{s.price_premium}</span> |{' '}
                      <span className="text-[11px] text-amber-700 font-semibold">VIP: ₹{s.price_vip}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">
                          {s.booked_seats_count} / {s.total_seats}
                        </span>
                        <span className="text-[10px] text-emerald-600 font-semibold">
                          ({s.available_seats_count} free)
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/seats?showId=${s.id}`}
                          className="p-1.5 text-gray-500 hover:text-brand-500 hover:bg-brand-50 rounded-lg transition"
                          title="Seat Map & Blocking"
                        >
                          <Armchair className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleOpenEditModal(s)}
                          className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                          title="Edit Schedule"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {s.status !== 'CANCELLED' && (
                          <button
                            onClick={() => handleCancelShow(s.id)}
                            className="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition"
                            title="Cancel Show"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteShow(s.id)}
                          className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Delete Show"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Schedule / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-scale-up">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-brand-500" />
                <span>{isEditing ? 'Edit Show Schedule' : 'Schedule New Movie Showtime'}</span>
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="p-6 space-y-4">
              {modalConflictError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <span>{modalConflictError}</span>
                </div>
              )}

              {/* Movie */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Select Movie *</label>
                <select
                  value={formData.movie_id}
                  onChange={(e) => setFormData({ ...formData, movie_id: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                  required
                >
                  {movies.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.runtime || 120} mins)
                    </option>
                  ))}
                </select>
              </div>

              {/* Theater & Screen Row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Theater *</label>
                  <select
                    value={formData.theater_id}
                    onChange={(e) => setFormData({ ...formData, theater_id: e.target.value, screen_id: '' })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                    required
                  >
                    {theaters.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.city})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Screen / Audi *</label>
                  <select
                    value={formData.screen_id}
                    onChange={(e) => setFormData({ ...formData, screen_id: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                    required
                  >
                    {screens.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name} ({sc.total_seats} seats)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date & Time Row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Show Date *</label>
                  <input
                    type="date"
                    value={formData.show_date}
                    onChange={(e) => setFormData({ ...formData, show_date: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Show Time (e.g. 10:15 AM) *</label>
                  <input
                    type="text"
                    placeholder="10:15 AM"
                    value={formData.show_time}
                    onChange={(e) => setFormData({ ...formData, show_time: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                    required
                  />
                </div>
              </div>

              {/* Format & Classic Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Format</label>
                  <select
                    value={formData.format}
                    onChange={(e) => setFormData({ ...formData, format: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                  >
                    <option value="2D">2D</option>
                    <option value="3D">3D</option>
                    <option value="IMAX 3D">IMAX 3D</option>
                    <option value="4DX">4DX</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Classic Tier Price (₹) *</label>
                  <input
                    type="number"
                    min="50"
                    value={formData.price_classic}
                    onChange={(e) => setFormData({ ...formData, price_classic: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                    required
                  />
                </div>
              </div>

              {/* Premium & VIP Prices */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Premium Tier Price (₹) *</label>
                  <input
                    type="number"
                    min="50"
                    value={formData.price_premium}
                    onChange={(e) => setFormData({ ...formData, price_premium: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">VIP Recliner Tier (₹) *</label>
                  <input
                    type="number"
                    min="50"
                    value={formData.price_vip}
                    onChange={(e) => setFormData({ ...formData, price_vip: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                    required
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSubmitting}
                  className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md transition disabled:opacity-50"
                >
                  {modalSubmitting ? 'Verifying & Saving...' : isEditing ? 'Save Changes' : 'Schedule Show'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminShowsPage;
