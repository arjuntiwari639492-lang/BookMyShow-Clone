import React, { useState, useEffect } from 'react';
import {
  Ticket,
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  Ban,
  Clock,
  Film,
  Building2,
  Calendar,
  X,
  CreditCard
} from 'lucide-react';
import { api } from '../../services/api';

const AdminBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Selected Booking Details Modal
  const [selectedBooking, setSelectedBooking] = useState(null);

  const fetchBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (dateFilter) params.date = dateFilter;

      const res = await api.getAdminBookings(params);
      setBookings(res.bookings || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [search, statusFilter, dateFilter]);

  const handleCancelBooking = async (bookingId, bookingRef) => {
    if (!window.confirm(`Are you sure you want to cancel order ${bookingRef}? Seats will be released back to inventory and payment marked REFUNDED.`)) {
      return;
    }

    try {
      await api.cancelAdminBooking(bookingId);
      setSuccessMsg(`Booking ${bookingRef} successfully cancelled and seats released.`);
      if (selectedBooking && selectedBooking.id === bookingId) {
        setSelectedBooking(null);
      }
      fetchBookings();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      alert(`Cancellation failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-gray-900 tracking-tight">Customer Bookings & Ticket Lifecycle</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Audit customer ticket purchases, manage payment statuses, inspect QR passes, and process refunds.
        </p>
      </div>

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by Reference Code, Email, or Movie Title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-brand-500 focus:bg-white transition"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-brand-500 transition"
        >
          <option value="">All Statuses</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-brand-500 transition"
        />

        {(search || statusFilter || dateFilter) && (
          <button
            onClick={() => {
              setSearch('');
              setStatusFilter('');
              setDateFilter('');
            }}
            className="px-3 py-2 text-xs text-brand-500 hover:text-brand-700 font-semibold"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500 text-xs">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading bookings records...
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-12 text-center text-gray-500 text-xs">
            No bookings found matching your search.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold uppercase tracking-wider border-b border-gray-100">
                <tr>
                  <th className="py-3 px-4">Booking Ref</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Movie & Showtime</th>
                  <th className="py-3 px-4">Seats Reserved</th>
                  <th className="py-3 px-4">Total Paid</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {bookings.map((b) => {
                  let seatArr = [];
                  try {
                    seatArr = JSON.parse(b.seat_numbers);
                  } catch {
                    seatArr = [b.seat_numbers];
                  }

                  const isConfirmed = b.booking_status === 'CONFIRMED';

                  return (
                    <tr key={b.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-brand-600">
                        {b.booking_reference}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-gray-900">{b.user_email}</p>
                        <p className="text-[10px] text-gray-400">{new Date(b.created_at).toLocaleString()}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-gray-900">{b.movie_title}</p>
                        <p className="text-[11px] text-gray-500">{b.theater_name} • {b.show_date} ({b.show_time})</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex px-2 py-0.5 bg-gray-100 font-mono text-[11px] font-semibold text-gray-800 rounded">
                          {seatArr.join(', ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-gray-900">
                        ₹{Number(b.total_amount).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4">
                        {isConfirmed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Confirmed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                            <XCircle className="w-3 h-3" /> Cancelled
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedBooking(b)}
                            className="p-1.5 text-gray-500 hover:text-brand-500 hover:bg-brand-50 rounded-lg transition"
                            title="Inspect Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isConfirmed && (
                            <button
                              onClick={() => handleCancelBooking(b.id, b.booking_reference)}
                              className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Cancel & Refund Booking"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-up">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div>
                <h2 className="text-base font-bold text-gray-900">Booking Ticket Pass</h2>
                <p className="font-mono text-xs text-brand-600 font-bold">{selectedBooking.booking_reference}</p>
              </div>
              <button onClick={() => setSelectedBooking(null)} className="p-1 text-gray-400 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* QR Code */}
              {selectedBooking.qr_code && (
                <div className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <img src={selectedBooking.qr_code} alt="QR Code" className="w-36 h-36 rounded-lg shadow-sm" />
                  <p className="text-[10px] text-gray-400 mt-2 font-mono">Digital Entry Pass Scan Code</p>
                </div>
              )}

              <div className="divide-y divide-gray-100 text-xs">
                <div className="py-2 flex justify-between">
                  <span className="text-gray-500">Movie Title</span>
                  <span className="font-bold text-gray-900">{selectedBooking.movie_title}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-gray-500">Theater</span>
                  <span className="font-semibold text-gray-800">{selectedBooking.theater_name}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-gray-500">Show Date & Time</span>
                  <span className="font-semibold text-gray-800">{selectedBooking.show_date} at {selectedBooking.show_time}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-gray-500">Customer Email</span>
                  <span className="font-semibold text-gray-800">{selectedBooking.user_email}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-gray-500">Seats Reserved</span>
                  <span className="font-mono font-bold text-brand-600">{selectedBooking.seat_numbers}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-gray-500">Total Amount</span>
                  <span className="font-bold text-gray-900">₹{Number(selectedBooking.total_amount).toFixed(2)}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-gray-500">Booking Status</span>
                  <span className={`font-bold ${selectedBooking.booking_status === 'CONFIRMED' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {selectedBooking.booking_status}
                  </span>
                </div>
              </div>

              {selectedBooking.booking_status === 'CONFIRMED' && (
                <button
                  type="button"
                  onClick={() => handleCancelBooking(selectedBooking.id, selectedBooking.booking_reference)}
                  className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center justify-center gap-1.5"
                >
                  <Ban className="w-4 h-4" />
                  <span>Cancel Booking & Process Refund</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBookingsPage;
