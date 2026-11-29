import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Tv,
  MapPin,
  Trash2,
  Edit2,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { api } from '../../services/api';

const AdminTheatersPage = () => {
  const [theaters, setTheaters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Theater modal
  const [isTheaterModalOpen, setIsTheaterModalOpen] = useState(false);
  const [editingTheaterId, setEditingTheaterId] = useState(null);
  const [theaterData, setTheaterData] = useState({ name: '', city: 'Mumbai', address: '', screens_count: 2 });

  // Screen modal
  const [expandedTheaterId, setExpandedTheaterId] = useState(null);
  const [screensMap, setScreensMap] = useState({});
  const [isScreenModalOpen, setIsScreenModalOpen] = useState(false);
  const [targetTheaterForScreen, setTargetTheaterForScreen] = useState(null);
  const [screenData, setScreenData] = useState({ name: 'Screen 3 (IMAX)', rows_count: 6, cols_count: 12 });

  const fetchTheaters = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminTheaters();
      setTheaters(res.theaters || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch theaters.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTheaters();
  }, []);

  const handleToggleTheaterScreens = async (theaterId) => {
    if (expandedTheaterId === theaterId) {
      setExpandedTheaterId(null);
      return;
    }
    setExpandedTheaterId(theaterId);
    if (!screensMap[theaterId]) {
      try {
        const res = await api.getAdminTheaterScreens(theaterId);
        setScreensMap(prev => ({ ...prev, [theaterId]: res.screens || [] }));
      } catch (err) {
        console.error('Error fetching screens:', err);
      }
    }
  };

  const handleOpenAddTheater = () => {
    setEditingTheaterId(null);
    setTheaterData({ name: '', city: 'Mumbai', address: '', screens_count: 2 });
    setIsTheaterModalOpen(true);
  };

  const handleOpenEditTheater = (t) => {
    setEditingTheaterId(t.id);
    setTheaterData({ name: t.name, city: t.city, address: t.address, screens_count: t.screens_count });
    setIsTheaterModalOpen(true);
  };

  const handleSubmitTheater = async (e) => {
    e.preventDefault();
    try {
      if (editingTheaterId) {
        await api.updateAdminTheater(editingTheaterId, theaterData);
        setSuccessMsg('Theater updated successfully!');
      } else {
        await api.createAdminTheater(theaterData);
        setSuccessMsg('Theater and default screens registered successfully!');
      }
      setIsTheaterModalOpen(false);
      fetchTheaters();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      alert(`Error saving theater: ${err.message}`);
    }
  };

  const handleDeleteTheater = async (id) => {
    if (!window.confirm('Are you sure you want to delete this theater? All screens and shows must be deleted or empty.')) return;
    try {
      await api.deleteAdminTheater(id);
      setSuccessMsg('Theater deleted successfully.');
      fetchTheaters();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      alert(`Deletion blocked: ${err.message}`);
    }
  };

  const handleOpenAddScreen = (theater) => {
    setTargetTheaterForScreen(theater);
    setScreenData({
      name: `Screen ${(screensMap[theater.id]?.length || 0) + 1} (4K Dolby Atmos)`,
      rows_count: 6,
      cols_count: 12,
    });
    setIsScreenModalOpen(true);
  };

  const handleSubmitScreen = async (e) => {
    e.preventDefault();
    try {
      await api.createAdminScreen(targetTheaterForScreen.id, screenData);
      setSuccessMsg('New screen/audi configured successfully!');
      setIsScreenModalOpen(false);
      // Reload screens for this theater
      const res = await api.getAdminTheaterScreens(targetTheaterForScreen.id);
      setScreensMap(prev => ({ ...prev, [targetTheaterForScreen.id]: res.screens || [] }));
      fetchTheaters();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      alert(`Error adding screen: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Theaters & Screens Management</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage cinema properties, audit auditoriums, screen layouts, and seating capacities.
          </p>
        </div>
        <button
          onClick={handleOpenAddTheater}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Theater</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Theaters List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500 text-xs">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading theaters...
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {theaters.map((t) => {
              const isExpanded = expandedTheaterId === t.id;
              const screens = screensMap[t.id] || [];

              return (
                <div key={t.id} className="transition">
                  <div className="p-5 flex items-center justify-between hover:bg-gray-50/60">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-gray-900">{t.name}</h3>
                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          <span>{t.address}, {t.city}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right hidden sm:block">
                        <p className="text-xs font-bold text-gray-900">{t.screen_count} Screens</p>
                        <p className="text-[11px] text-brand-500 font-semibold">{t.show_count} active shows</p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleToggleTheaterScreens(t.id)}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                        >
                          <Tv className="w-3.5 h-3.5" />
                          <span>Screens</span>
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => handleOpenEditTheater(t)}
                          className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                          title="Edit Theater"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTheater(t.id)}
                          className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Delete Theater"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Screens Sub-panel */}
                  {isExpanded && (
                    <div className="bg-gray-50/70 p-5 border-t border-gray-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                          <Tv className="w-3.5 h-3.5 text-brand-500" />
                          <span>Auditoriums & Screens in {t.name}</span>
                        </h4>
                        <button
                          onClick={() => handleOpenAddScreen(t)}
                          className="px-3 py-1 bg-brand-50 hover:bg-brand-100 text-brand-600 rounded-lg text-xs font-bold transition flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Screen</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {screens.map((sc) => (
                          <div key={sc.id} className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm space-y-1">
                            <p className="text-xs font-bold text-gray-900">{sc.name}</p>
                            <p className="text-[11px] text-gray-500">
                              {sc.rows_count} Rows × {sc.cols_count} Columns = <span className="font-bold text-gray-700">{sc.total_seats} Total Seats</span>
                            </p>
                            <p className="text-[10px] text-brand-500 font-medium">
                              {sc.show_count || 0} scheduled showtimes
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Theater Modal */}
      {isTheaterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-up">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h2 className="text-base font-bold text-gray-900">
                {editingTheaterId ? 'Edit Theater Details' : 'Register New Theater Property'}
              </h2>
              <button onClick={() => setIsTheaterModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitTheater} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Theater Name *</label>
                <input
                  type="text"
                  placeholder="PVR INOX: Phoenix Mall"
                  value={theaterData.name}
                  onChange={(e) => setTheaterData({ ...theaterData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">City *</label>
                <input
                  type="text"
                  placeholder="Mumbai, Delhi-NCR, Bengaluru..."
                  value={theaterData.city}
                  onChange={(e) => setTheaterData({ ...theaterData, city: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Full Street Address *</label>
                <textarea
                  rows="2"
                  placeholder="Building, street, landmark, area"
                  value={theaterData.address}
                  onChange={(e) => setTheaterData({ ...theaterData, address: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsTheaterModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md transition"
                >
                  {editingTheaterId ? 'Update Theater' : 'Save Theater'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Screen Modal */}
      {isScreenModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-up">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h2 className="text-base font-bold text-gray-900">
                Add Screen to {targetTheaterForScreen?.name}
              </h2>
              <button onClick={() => setIsScreenModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitScreen} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Auditorium Name *</label>
                <input
                  type="text"
                  value={screenData.name}
                  onChange={(e) => setScreenData({ ...screenData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Rows Count *</label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={screenData.rows_count}
                    onChange={(e) => setScreenData({ ...screenData, rows_count: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Columns / Row *</label>
                  <input
                    type="number"
                    min="1"
                    max="25"
                    value={screenData.cols_count}
                    onChange={(e) => setScreenData({ ...screenData, cols_count: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                    required
                  />
                </div>
              </div>

              <div className="p-3 bg-brand-50 text-brand-800 rounded-xl text-xs font-medium">
                Total Seating Capacity: <strong>{screenData.rows_count * screenData.cols_count} seats</strong> (Rows A-{String.fromCharCode(64 + Number(screenData.rows_count))})
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsScreenModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md transition"
                >
                  Create Screen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminTheatersPage;
