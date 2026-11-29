import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  DollarSign,
  Ticket,
  Calendar,
  Building2,
  Film,
  Users,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { api } from '../../services/api';

const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getAdminDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to fetch dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 rounded-full border-4 border-brand-500 border-t-transparent animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700">
        <p className="font-bold">Error loading dashboard</p>
        <p className="text-sm mt-1">{error}</p>
        <button
          onClick={fetchDashboard}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-semibold hover:bg-red-700 transition"
        >
          Retry
        </button>
      </div>
    );
  }

  const { stats, recentBookings, upcomingShows, bookingTrends, popularMovies, theaterBreakdown } = data;

  return (
    <div className="space-y-6">
      {/* Page Title & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Admin Executive Dashboard</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Real-time theater operations, financial metrics, and automated booking management.
          </p>
        </div>
        <button
          onClick={fetchDashboard}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 shadow-sm transition self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Gross Revenue</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              ₹
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 mt-2">
            ₹{stats.totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            <span>Actual verified transactions</span>
          </p>
        </div>

        {/* Confirmed Bookings */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Bookings</span>
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-500 flex items-center justify-center">
              <Ticket className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 mt-2">{stats.confirmedBookings}</p>
          <p className="text-[11px] text-gray-500 font-medium mt-1">
            {stats.cancelledBookings} cancelled orders recorded
          </p>
        </div>

        {/* Active Shows */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Scheduled Shows</span>
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-500 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 mt-2">{stats.totalShows}</p>
          <p className="text-[11px] text-gray-500 font-medium mt-1">
            Across {stats.totalScreens} screens
          </p>
        </div>

        {/* Theaters Network */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Theaters</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 mt-2">{stats.totalTheaters}</p>
          <p className="text-[11px] text-gray-500 font-medium mt-1">
            {stats.totalMovies} movies cataloged
          </p>
        </div>
      </div>

      {/* Middle Row: Recent Bookings & Popular Movies */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Bookings Table (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Ticket className="w-4 h-4 text-brand-500" />
              <span>Recent Ticket Reservations</span>
            </h2>
            <span className="text-xs text-gray-500">Latest 10 orders</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold uppercase tracking-wider border-y border-gray-100">
                <tr>
                  <th className="py-2.5 px-3">Reference</th>
                  <th className="py-2.5 px-3">Movie & Theater</th>
                  <th className="py-2.5 px-3">Seats</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {recentBookings.map((b) => {
                  let seatArray = [];
                  try {
                    seatArray = JSON.parse(b.seat_numbers);
                  } catch {
                    seatArray = [b.seat_numbers];
                  }
                  return (
                    <tr key={b.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-3 px-3 font-mono font-bold text-brand-600">
                        {b.booking_reference}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-gray-900 truncate max-w-[180px]">{b.movie_title || 'Movie'}</p>
                        <p className="text-[11px] text-gray-500 truncate max-w-[180px]">{b.theater_name} • {b.show_date}</p>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex px-2 py-0.5 bg-gray-100 font-mono text-[11px] font-semibold text-gray-800 rounded">
                          {seatArray.join(', ')}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-gray-900">
                        ₹{Number(b.total_amount).toFixed(2)}
                      </td>
                      <td className="py-3 px-3">
                        {b.booking_status === 'CONFIRMED' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Confirmed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                            <XCircle className="w-3 h-3" /> Cancelled
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Movies by Volume (1 col) */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Film className="w-4 h-4 text-brand-500" />
              <span>Top Box Office Titles</span>
            </h2>
          </div>

          <div className="space-y-3">
            {popularMovies.map((m, index) => (
              <div key={m.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition border border-gray-50">
                <span className="w-5 text-center font-bold text-xs text-gray-400">#{index + 1}</span>
                <img
                  src={m.poster_path}
                  alt={m.title}
                  className="w-10 h-14 object-cover rounded-lg shadow-sm flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-900 truncate">{m.title}</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">{m.booking_count} bookings</p>
                  <p className="text-xs font-bold text-emerald-600">₹{Number(m.gross_revenue).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Upcoming Shows & Theater Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Shows Preview */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-600" />
            <span>Next Scheduled Shows</span>
          </h2>

          <div className="divide-y divide-gray-100">
            {upcomingShows.slice(0, 6).map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-gray-900">{s.movie_title}</p>
                  <p className="text-[11px] text-gray-500">{s.theater_name} • {s.screen_name}</p>
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-600 font-bold text-[10px]">
                    {s.format}
                  </span>
                  <p className="text-[11px] text-gray-600 mt-0.5 font-medium">{s.show_date} at {s.show_time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Theater Performance Breakdown */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-600" />
            <span>Theaters Activity</span>
          </h2>

          <div className="divide-y divide-gray-100">
            {theaterBreakdown.map((t) => (
              <div key={t.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-gray-900">{t.name}</p>
                  <p className="text-[11px] text-gray-500">{t.city}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-bold text-gray-900">{t.shows_count} shows</p>
                    <p className="text-[11px] text-brand-500 font-semibold">{t.bookings_count} bookings</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
