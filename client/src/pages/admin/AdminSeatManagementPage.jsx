import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Armchair,
  Lock,
  Unlock,
  Ban,
  CheckCircle2,
  AlertCircle,
  Clock,
  Film,
  Building2,
  Calendar,
  X,
  Info
} from 'lucide-react';
import { api } from '../../services/api';

const AdminSeatManagementPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialShowId = searchParams.get('showId') || '';

  const [shows, setShows] = useState([]);
  const [selectedShowId, setSelectedShowId] = useState(initialShowId);
  const [seatData, setSeatData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Selected seats for batch administrative action
  const [selectedSeatCodes, setSelectedSeatCodes] = useState([]);
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [blockReason, setBlockReason] = useState('Administrative Hold / Maintenance');
  const [actionLoading, setActionLoading] = useState(false);

  // Load list of available shows for the dropdown
  useEffect(() => {
    api.getAdminShows({ limit: 50 })
      .then(res => {
        const showList = res.shows || [];
        setShows(showList);
        if (!selectedShowId && showList.length > 0) {
          setSelectedShowId(showList[0].id);
        }
      })
      .catch(err => console.error('Failed to load shows:', err));
  }, []);

  const loadSeats = async (showId) => {
    if (!showId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getAdminShowSeats(showId);
      setSeatData(res);
      setSelectedSeatCodes([]);
    } catch (err) {
      setError(err.message || 'Failed to fetch seat layout.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedShowId) {
      loadSeats(selectedShowId);
      setSearchParams({ showId: selectedShowId });
    }
  }, [selectedShowId]);

  const toggleSeatSelection = (seat) => {
    if (seat.status === 'BOOKED') {
      return; // Cannot modify booked seats here (cancel booking via bookings page)
    }

    if (selectedSeatCodes.includes(seat.seatCode)) {
      setSelectedSeatCodes(selectedSeatCodes.filter(s => s !== seat.seatCode));
    } else {
      setSelectedSeatCodes([...selectedSeatCodes, seat.seatCode]);
    }
  };

  const handleBlockSelected = async (e) => {
    e.preventDefault();
    if (selectedSeatCodes.length === 0) return;

    setActionLoading(true);
    try {
      await api.blockAdminSeats(selectedShowId, {
        seat_numbers: selectedSeatCodes,
        reason: blockReason,
      });
      setSuccessMsg(`Successfully blocked ${selectedSeatCodes.length} seat(s).`);
      setIsBlockModalOpen(false);
      setSelectedSeatCodes([]);
      loadSeats(selectedShowId);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      alert(`Failed to block seats: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReleaseSelected = async () => {
    if (selectedSeatCodes.length === 0) return;
    if (!window.confirm(`Release ${selectedSeatCodes.length} seat(s) back to public inventory?`)) return;

    setActionLoading(true);
    try {
      await api.releaseAdminSeats(selectedShowId, {
        seat_numbers: selectedSeatCodes,
      });
      setSuccessMsg(`Released ${selectedSeatCodes.length} seat(s) to public availability.`);
      setSelectedSeatCodes([]);
      loadSeats(selectedShowId);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      alert(`Failed to release seats: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Group seats by row for display
  const rowLabels = ['A', 'B', 'C', 'D', 'E', 'F'];
  const groupedSeats = {};
  rowLabels.forEach(r => { groupedSeats[r] = []; });
  if (seatData?.seats) {
    seatData.seats.forEach(s => {
      if (!groupedSeats[s.row]) groupedSeats[s.row] = [];
      groupedSeats[s.row].push(s);
    });
  }

  // Determine if selection is all blocked seats
  const hasBlockedInSelection = selectedSeatCodes.some(code => {
    const s = seatData?.seats?.find(x => x.seatCode === code);
    return s?.status === 'BLOCKED';
  });

  const hasAvailableInSelection = selectedSeatCodes.some(code => {
    const s = seatData?.seats?.find(x => x.seatCode === code);
    return s?.status === 'AVAILABLE' || s?.status === 'LOCKED';
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Seat Inventory & Reservation Engine</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Inspect real-time seat locks, customer bookings, and block/reserve VIP seats.
          </p>
        </div>

        {/* Showtime Selector Dropdown */}
        <div className="w-full sm:w-80">
          <select
            value={selectedShowId}
            onChange={(e) => setSelectedShowId(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 shadow-sm outline-none focus:border-brand-500"
          >
            {shows.map((s) => (
              <option key={s.id} value={s.id}>
                {s.movie_title} ({s.show_date} • {s.show_time})
              </option>
            ))}
          </select>
        </div>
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

      {seatData && (
        <div className="space-y-6">
          {/* Show Meta Bar & Real-time KPI Stats */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 bg-brand-50 text-brand-600 rounded text-[10px] font-bold">
                  {seatData.show.format}
                </span>
                <h2 className="text-base font-bold text-gray-900">{seatData.show.movie_title}</h2>
              </div>
              <p className="text-xs text-gray-500">
                {seatData.show.theater_name} • {seatData.show.screen_name} • {seatData.show.show_date} at {seatData.show.show_time}
              </p>
            </div>

            {/* Counts Pills */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl font-bold">
                {seatData.stats.availableCount} Available
              </div>
              <div className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-xl font-bold">
                {seatData.stats.bookedCount} Booked
              </div>
              <div className="px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl font-bold">
                {seatData.stats.lockedCount} Locked
              </div>
              <div className="px-3 py-1.5 bg-gray-100 text-gray-700 border border-gray-300 rounded-xl font-bold">
                {seatData.stats.blockedCount} Blocked
              </div>
            </div>
          </div>

          {/* Action Toolbar when seats are selected */}
          {selectedSeatCodes.length > 0 && (
            <div className="p-4 bg-brand-800 text-white rounded-2xl shadow-xl flex items-center justify-between animate-scale-up">
              <div className="flex items-center gap-3">
                <Armchair className="w-5 h-5 text-brand-100" />
                <div>
                  <p className="text-xs font-bold">
                    {selectedSeatCodes.length} Seat(s) Selected: {selectedSeatCodes.join(', ')}
                  </p>
                  <p className="text-[11px] text-brand-100">
                    Apply administrative hold or release back to public inventory.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedSeatCodes([])}
                  className="px-3 py-1.5 text-xs text-brand-100 hover:text-white"
                >
                  Clear Selection
                </button>

                {hasAvailableInSelection && (
                  <button
                    onClick={() => setIsBlockModalOpen(true)}
                    className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow transition flex items-center gap-1.5"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Block Seats</span>
                  </button>
                )}

                {hasBlockedInSelection && (
                  <button
                    onClick={handleReleaseSelected}
                    disabled={actionLoading}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow transition flex items-center gap-1.5"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Release Seats</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Seat Layout Cinema Screen View */}
          <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm overflow-x-auto text-center space-y-6">
            {/* Screen indicator */}
            <div className="max-w-xl mx-auto mb-8">
              <div className="h-2 bg-gradient-to-r from-brand-100 via-brand-500 to-brand-100 rounded-full shadow-md mb-2"></div>
              <p className="text-[11px] text-gray-400 font-bold uppercase tracking-widest">
                Cinema Screen This Way
              </p>
            </div>

            {/* Hall Rows */}
            <div className="inline-block min-w-[600px] space-y-3">
              {rowLabels.map((rowLetter) => {
                const seatsInRow = groupedSeats[rowLetter] || [];
                const tierName = rowLetter === 'E' || rowLetter === 'F' ? 'VIP Recliner (Back)' : rowLetter === 'C' || rowLetter === 'D' ? 'Platinum' : 'Classic (Front)';
                const price = rowLetter === 'E' || rowLetter === 'F' ? seatData.show.price_vip : rowLetter === 'C' || rowLetter === 'D' ? seatData.show.price_premium : seatData.show.price_classic;

                return (
                  <div key={rowLetter} className="flex items-center justify-center gap-3">
                    <span className="w-6 text-xs font-bold text-gray-400">{rowLetter}</span>
                    <div className="flex items-center gap-2">
                      {seatsInRow.map((seat) => {
                        const isSelected = selectedSeatCodes.includes(seat.seatCode);

                        // Status colors
                        let seatBg = 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100';
                        let tooltipText = `${seat.seatCode} (${seat.tier}) - ₹${seat.price} Available`;

                        if (seat.status === 'BOOKED') {
                          seatBg = 'bg-rose-100 border-rose-300 text-rose-800 cursor-not-allowed';
                          tooltipText = `${seat.seatCode} BOOKED by ${seat.occupant?.userEmail || 'Customer'} (Ref: ${seat.occupant?.bookingRef})`;
                        } else if (seat.status === 'BLOCKED') {
                          seatBg = 'bg-gray-800 border-gray-900 text-gray-300 line-through';
                          tooltipText = `${seat.seatCode} BLOCKED: ${seat.occupant?.reason || 'Administrative Hold'}`;
                        } else if (seat.status === 'LOCKED') {
                          seatBg = 'bg-amber-100 border-amber-300 text-amber-800';
                          tooltipText = `${seat.seatCode} LOCKED in checkout session`;
                        }

                        if (isSelected) {
                          seatBg = 'bg-brand-500 border-brand-600 text-white shadow-md scale-110';
                        }

                        return (
                          <button
                            key={seat.seatCode}
                            type="button"
                            onClick={() => toggleSeatSelection(seat)}
                            title={tooltipText}
                            className={`w-8 h-8 rounded-lg border text-xs font-bold flex items-center justify-center transition-all ${seatBg}`}
                          >
                            {seat.col}
                          </button>
                        );
                      })}
                    </div>
                    <span className="w-20 text-[10px] text-gray-400 font-semibold text-left">
                      {tierName} (₹{price})
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Seat Status Legend */}
            <div className="flex flex-wrap items-center justify-center gap-6 pt-6 border-t border-gray-100 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-emerald-50 border border-emerald-300 flex items-center justify-center text-[10px] font-bold text-emerald-700">
                  1
                </div>
                <span>Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-amber-100 border border-amber-300 flex items-center justify-center text-[10px] font-bold text-amber-800">
                  <Clock className="w-3 h-3" />
                </div>
                <span>Locked (Checkout)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-rose-100 border border-rose-300 flex items-center justify-center text-[10px] font-bold text-rose-800">
                  <Armchair className="w-3 h-3" />
                </div>
                <span>Booked</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-gray-800 border border-gray-900 flex items-center justify-center text-[10px] font-bold text-gray-300 line-through">
                  <Ban className="w-3 h-3" />
                </div>
                <span>Blocked (Admin Hold)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-brand-500 text-white flex items-center justify-center text-[10px] font-bold">
                  ✓
                </div>
                <span>Selected</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Block Seats Modal */}
      {isBlockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-up">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Ban className="w-4 h-4 text-rose-600" />
                <span>Administrative Seat Hold</span>
              </h2>
              <button onClick={() => setIsBlockModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleBlockSelected} className="p-6 space-y-4">
              <p className="text-xs text-gray-600">
                You are about to block <strong>{selectedSeatCodes.length} seat(s)</strong>: {selectedSeatCodes.join(', ')}.
                These seats will not be selectable or purchaseable by customers.
              </p>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Reason for Hold *</label>
                <select
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500 mb-2"
                >
                  <option value="Administrative Hold / Maintenance">Administrative Hold / Maintenance</option>
                  <option value="VIP Guest Reservation">VIP Guest Reservation</option>
                  <option value="Damaged Recliner / Audio Broken">Damaged Recliner / Audio Broken</option>
                  <option value="House Security Hold">House Security Hold</option>
                </select>
                <input
                  type="text"
                  placeholder="Or enter custom reason"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-brand-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsBlockModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md transition disabled:opacity-50"
                >
                  {actionLoading ? 'Holding Seats...' : 'Confirm Block'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSeatManagementPage;
