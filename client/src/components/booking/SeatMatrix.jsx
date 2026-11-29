import React from 'react';
import { Monitor, Check, Lock, AlertCircle } from 'lucide-react';
import { useBooking } from '../../context/BookingContext';

const SeatMatrix = ({ layout, show, onProceed }) => {
  const { selectedSeats, toggleSeat, calculateSubtotal, calculateTotal } = useBooking();

  if (!layout || !layout.rows) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Legend Header */}
      <div className="flex flex-wrap items-center justify-center gap-6 mb-8 text-xs font-semibold text-gray-600 bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded border border-gray-300 bg-white shadow-sm"></div>
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-brand-500 text-white flex items-center justify-center text-[10px]">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-gray-300 text-gray-500 flex items-center justify-center text-[10px]">
            ✕
          </div>
          <span>Already Sold</span>
        </div>
      </div>

      {/* Screen Representation */}
      <div className="text-center mb-10">
        <div className="relative max-w-md mx-auto mb-2">
          <div className="h-2 bg-gradient-to-r from-transparent via-cyan-400 to-transparent rounded-full shadow-[0_0_15px_rgba(34,211,238,0.7)]"></div>
          <div className="h-6 border-b-2 border-cyan-300/40 rounded-[50%] mt-[-10px]"></div>
        </div>
        <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-gray-400 tracking-widest uppercase">
          <Monitor className="w-4 h-4 text-cyan-500" />
          <span>All Eyes This Way Please (SCREEN)</span>
        </div>
      </div>

      {/* Seat Rows by Tier */}
      <div className="space-y-6 bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm">
        {layout.rows.map((rowGroup, rIdx) => {
          // Check if tier changes between rows to add section label
          const prevRow = rIdx > 0 ? layout.rows[rIdx - 1] : null;
          const showTierHeader = !prevRow || prevRow.tier !== rowGroup.tier;

          return (
            <div key={rowGroup.row} className="space-y-2">
              {showTierHeader && (
                <div className="flex items-center gap-2 pb-1 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
                  <span>{rowGroup.tier}</span>
                  <span className="text-brand-600 font-extrabold">• ₹{rowGroup.price}</span>
                  {rowGroup.tier.toLowerCase().includes('recliner') && (
                    <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold normal-case">
                      Back Rows • Luxury Recliners
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center justify-center gap-1.5 sm:gap-2.5">
                {/* Row Letter */}
                <span className="w-5 text-center text-xs font-black text-gray-400 mr-1 sm:mr-3">
                  {rowGroup.row}
                </span>

                {/* Seat buttons */}
                <div className="flex items-center gap-1 sm:gap-2">
                  {rowGroup.seats.map((seat, sIdx) => {
                    const isSelected = selectedSeats.some((s) => s.seatCode === seat.seatCode);
                    const isBooked = seat.isBooked;

                    // Add an aisle break in the middle
                    const isAisle = sIdx === Math.floor(rowGroup.seats.length / 2) - 1;

                    return (
                      <React.Fragment key={seat.seatCode}>
                        <button
                          type="button"
                          disabled={isBooked}
                          onClick={() => toggleSeat(seat)}
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md text-[11px] font-bold transition-all duration-150 flex items-center justify-center ${
                            isBooked
                              ? 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300'
                              : isSelected
                              ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30 scale-105 animate-seat-pop font-black'
                              : 'bg-white border border-gray-300 hover:border-brand-500 hover:text-brand-600 text-gray-700 shadow-sm'
                          }`}
                          title={isBooked ? `${seat.seatCode} (Sold)` : `${seat.seatCode} (₹${seat.price})`}
                        >
                          {isSelected ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            seat.seatNumber
                          )}
                        </button>

                        {/* Visual Aisle Spacer */}
                        {isAisle && <div className="w-3 sm:w-6"></div>}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Bottom Bar when Seats are Selected */}
      {selectedSeats.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 shadow-2xl py-3 px-4 md:px-8 z-30 animate-fade-in">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-500">Seats Selected:</span>
                <span className="font-extrabold text-sm text-brand-600">
                  {selectedSeats.map((s) => s.seatCode).join(', ')}
                </span>
                <span className="text-xs text-gray-400">({selectedSeats.length} Ticket{selectedSeats.length > 1 ? 's' : ''})</span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Ticket Subtotal: <span className="font-bold text-gray-800">₹{calculateSubtotal()}</span> + Taxes
              </p>
            </div>

            <button
              onClick={onProceed}
              className="w-full sm:w-auto bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-bold px-8 py-3 rounded-xl text-sm transition shadow-lg shadow-brand-500/30 flex items-center justify-center gap-2"
            >
              <span>Pay ₹{calculateTotal().toFixed(2)}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SeatMatrix;
