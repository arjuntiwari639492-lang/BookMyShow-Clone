import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, CreditCard, ShieldCheck, Mail, Phone, AlertCircle, CheckCircle, Smartphone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { api } from '../../services/api';

const CheckoutModal = ({ isOpen, onClose, show }) => {
  const { user } = useAuth();
  const { selectedSeats, calculateSubtotal, calculateConvenienceFee, calculateTotal, clearSeats } = useBooking();
  const navigate = useNavigate();

  const [email, setEmail] = useState(user ? user.email : '');
  const [phone, setPhone] = useState(user?.phone || '+91 9876543210');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen || !show) return null;

  const seatCodes = selectedSeats.map((s) => s.seatCode);
  const subtotal = calculateSubtotal();
  const convenienceFee = calculateConvenienceFee();
  const grandTotal = calculateTotal();

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!email) {
      setErrorMessage('Please provide an email address for your digital ticket delivery.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage('');

    try {
      const res = await api.createBooking({
        showId: show.show_id,
        seatNumbers: seatCodes,
        userEmail: email.trim(),
        userPhone: phone.trim(),
        paymentMethod: paymentMethod === 'upi' ? 'UPI Gateway' : 'Credit / Debit Card',
      });

      if (res.success && res.booking) {
        clearSeats();
        onClose();
        navigate(`/booking/ticket/${res.booking.bookingReference}`);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Payment processing failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-scale-up my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-base font-bold text-gray-900">Order Summary & Checkout</h3>
            <p className="text-xs text-gray-500 mt-0.5">Instant booking confirmation</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-200/50 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {errorMessage && (
            <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Show Details Card */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-2">
            <h4 className="text-base font-black text-gray-900">{show.movie_title}</h4>
            <p className="text-xs text-gray-600 font-medium">
              {show.theater_name} • {show.screen_name} ({show.format})
            </p>
            <div className="flex items-center justify-between pt-1 text-xs text-gray-500 border-t border-gray-200/60">
              <span>Date: <strong className="text-gray-700">{show.show_date}</strong></span>
              <span>Time: <strong className="text-gray-700">{show.show_time}</strong></span>
            </div>
          </div>

          {/* Seats & Price Breakdown */}
          <div className="border border-gray-200 rounded-xl p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-bold text-gray-800">
              <span>Selected Seats ({seatCodes.length})</span>
              <span className="text-brand-600 font-black">{seatCodes.join(', ')}</span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>Ticket Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>Convenience Fee (incl. 18% GST)</span>
              <span>₹{convenienceFee.toFixed(2)}</span>
            </div>
            <div className="border-t border-gray-200 pt-2 flex items-center justify-between text-sm font-black text-gray-900">
              <span>Total Payable</span>
              <span className="text-base text-brand-600">₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Contact Details Form */}
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Send Ticket To Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Mobile Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>
            </div>

            {/* Payment Options */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700">Select Payment Mode</label>
              <div className="grid grid-cols-2 gap-3">
                <label className={`flex items-center gap-2 p-3 border rounded-xl cursor-pointer text-xs font-bold transition ${
                  paymentMethod === 'upi' ? 'border-brand-500 bg-brand-50/50 text-brand-700' : 'border-gray-200 text-gray-700'
                }`}>
                  <input
                    type="radio"
                    name="payMode"
                    checked={paymentMethod === 'upi'}
                    onChange={() => setPaymentMethod('upi')}
                    className="text-brand-500 focus:ring-brand-500"
                  />
                  <Smartphone className="w-4 h-4" />
                  <span>UPI / QR</span>
                </label>

                <label className={`flex items-center gap-2 p-3 border rounded-xl cursor-pointer text-xs font-bold transition ${
                  paymentMethod === 'card' ? 'border-brand-500 bg-brand-50/50 text-brand-700' : 'border-gray-200 text-gray-700'
                }`}>
                  <input
                    type="radio"
                    name="payMode"
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                    className="text-brand-500 focus:ring-brand-500"
                  />
                  <CreditCard className="w-4 h-4" />
                  <span>Cards</span>
                </label>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-gray-500">
              <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
              <span>Safe & Secure 256-bit SSL transaction verified.</span>
            </div>

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3 px-4 bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-black rounded-xl text-sm transition shadow-lg shadow-brand-500/25 mt-2 flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                  <span>Confirming Seat Reservation...</span>
                </>
              ) : (
                <span>Pay ₹{grandTotal.toFixed(2)} & Generate Ticket</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CheckoutModal;
