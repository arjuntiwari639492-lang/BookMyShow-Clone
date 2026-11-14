import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle, Printer, Download, MapPin, Calendar, Clock, Film, Ticket as TicketIcon } from 'lucide-react';
import Loader from '../components/common/Loader';
import { api } from '../services/api';

const TicketPage = () => {
  const { ref } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const fetchTicket = async () => {
      try {
        setLoading(true);
        const res = await api.getBookingByRef(ref);
        setBooking(res.booking);
      } catch (err) {
        console.error('Failed to load ticket:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTicket();
  }, [ref]);

  if (loading) {
    return <Loader message="Generating digital ticket and entry pass..." />;
  }

  if (!booking) {
    return (
      <div className="text-center py-24">
        <h2 className="text-2xl font-bold text-gray-800">Ticket Not Found</h2>
        <p className="text-sm text-gray-500 mt-2">Could not retrieve booking reference {ref}.</p>
        <Link to="/" className="mt-4 inline-block px-6 py-2.5 bg-brand-500 text-white font-bold rounded-lg text-sm">
          Return to Home
        </Link>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Success Header Notification */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center space-y-1">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-black text-emerald-900">Booking Confirmed!</h2>
          <p className="text-xs text-emerald-700">
            A confirmation email with your M-Ticket has been sent to <strong>{booking.user_email}</strong>.
          </p>
        </div>

        {/* The Digital E-Ticket Card */}
        <div id="print-ticket" className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-200">
          {/* Ticket Header Strip */}
          <div className="bg-darkNav-900 text-white p-6 relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded bg-brand-500 flex items-center justify-center text-white font-black text-sm">
                  C
                </span>
                <span className="text-base font-black tracking-wide">CinePass M-Ticket</span>
              </div>
              <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 font-bold text-xs">
                CONFIRMED
              </span>
            </div>

            <div className="mt-4 flex gap-4 items-center">
              <img
                src={`https://image.tmdb.org/t/p/w185${booking.poster_path}`}
                alt={booking.movie_title}
                className="w-16 h-24 object-cover rounded-xl shadow-md border border-white/20 flex-shrink-0"
                onError={(e) => { e.target.src = 'https://via.placeholder.com/100x150?text=Poster'; }}
              />
              <div>
                <h3 className="text-xl font-black leading-tight">{booking.movie_title}</h3>
                <p className="text-xs text-gray-400 mt-0.5">{booking.theater_name}</p>
                <p className="text-xs text-brand-400 font-semibold mt-1">
                  {booking.screen_name} • {booking.format}
                </p>
              </div>
            </div>
          </div>

          {/* Ticket Body: Cutout Notch Divider */}
          <div className="relative border-b-2 border-dashed border-gray-200 py-1">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 bg-gray-100 rounded-full border-r border-gray-200"></div>
            <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-6 h-6 bg-gray-100 rounded-full border-l border-gray-200"></div>
          </div>

          {/* Ticket Middle: Timing, Date & Seats */}
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <span className="text-gray-400 text-[10px] uppercase font-bold flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Date & Time
                </span>
                <p className="text-sm font-black text-gray-900 mt-1">{booking.show_date}</p>
                <p className="text-xs text-gray-600 font-bold">{booking.show_time}</p>
              </div>

              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <span className="text-gray-400 text-[10px] uppercase font-bold flex items-center gap-1">
                  <TicketIcon className="w-3.5 h-3.5" /> Reserved Seats
                </span>
                <p className="text-sm font-black text-brand-600 mt-1">
                  {Array.isArray(booking.seats) ? booking.seats.join(', ') : booking.seat_numbers}
                </p>
                <p className="text-xs text-gray-500">{booking.seats?.length || 1} Seat(s)</p>
              </div>
            </div>

            {/* QR Code Entry Area */}
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-200 gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                  Booking Reference
                </span>
                <p className="text-lg font-black text-gray-900 tracking-wider">
                  {booking.booking_reference}
                </p>
                <p className="text-[11px] text-gray-500">
                  Scan this QR code at cinema turnstile or usher checkpoint
                </p>
              </div>

              <div className="w-24 h-24 p-1.5 bg-white rounded-xl shadow-sm border border-gray-200 flex-shrink-0">
                <img
                  src={booking.qr_code || `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${booking.booking_reference}`}
                  alt="Entry QR Code"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            {/* Financials & Status */}
            <div className="flex items-center justify-between text-xs pt-2 border-t border-gray-100 text-gray-500">
              <span>Amount Paid: <strong className="text-gray-900 text-sm">₹{booking.total_amount}</strong></span>
              <span className="text-[11px]">Payment: <strong className="text-emerald-600">PAID</strong></span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="flex-1 py-3 px-4 bg-darkNav-800 hover:bg-darkNav-900 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 shadow"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save Ticket</span>
          </button>

          <Link
            to="/"
            className="flex-1 py-3 px-4 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs transition text-center shadow shadow-brand-500/20"
          >
            Book Another Movie
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TicketPage;
