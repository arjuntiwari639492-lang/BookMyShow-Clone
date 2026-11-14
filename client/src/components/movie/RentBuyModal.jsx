import React, { useState } from 'react';
import { X, CheckCircle, Film, CreditCard, ShieldCheck } from 'lucide-react';

const RentBuyModal = ({ isOpen, onClose, mode = 'Rent', price = 149, movieTitle = 'Movie' }) => {
  const [isSuccess, setIsSuccess] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [processing, setProcessing] = useState(false);

  if (!isOpen) return null;

  const handlePay = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setIsSuccess(true);
    }, 1200);
  };

  const handleClose = () => {
    setIsSuccess(false);
    setProcessing(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
          <div className="flex items-center gap-2">
            <Film className="w-5 h-5 text-brand-500" />
            <h3 className="text-base font-bold text-gray-800">
              {mode === 'Rent' ? 'Rent for 48 Hours' : 'Buy & Keep Digital Copy'}
            </h3>
          </div>
          <button
            onClick={handleClose}
            className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-200/50 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {isSuccess ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-bold text-gray-900">Payment Successful!</h4>
              <p className="text-xs text-gray-600">
                You have successfully {mode === 'Rent' ? 'rented' : 'purchased'}{' '}
                <span className="font-bold text-gray-800">{movieTitle}</span>.
              </p>
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 font-semibold">
                {mode === 'Rent'
                  ? 'Access valid for 30 days. Once started, you have 48 hours to finish watching.'
                  : 'Added to your permanent digital CinePass library. Watch anytime in 4K UHD.'}
              </div>
              <button
                onClick={handleClose}
                className="w-full mt-4 py-2.5 bg-brand-500 text-white font-bold rounded-xl text-sm shadow hover:bg-brand-600 transition"
              >
                Start Watching Now
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Movie Title</p>
                <p className="text-base font-bold text-gray-800 mt-0.5">{movieTitle}</p>
              </div>

              <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-gray-600">{mode} Price</span>
                  <p className="text-xs text-gray-400">Includes all applicable entertainment taxes</p>
                </div>
                <span className="text-xl font-black text-gray-900">₹ {price}</span>
              </div>

              {/* Payment Methods */}
              <div className="space-y-2 pt-2">
                <p className="text-xs font-bold text-gray-700">Select Payment Method</p>
                <label className="flex items-center gap-3 p-3 border rounded-xl cursor-pointer hover:bg-gray-50 transition">
                  <input
                    type="radio"
                    name="payOption"
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                    className="text-brand-500 focus:ring-brand-500"
                  />
                  <CreditCard className="w-4 h-4 text-gray-600" />
                  <span className="text-xs font-semibold text-gray-800">Credit / Debit Card (Visa, RuPay, MC)</span>
                </label>

                <label className="flex items-center gap-3 p-3 border rounded-xl cursor-pointer hover:bg-gray-50 transition">
                  <input
                    type="radio"
                    name="payOption"
                    checked={paymentMethod === 'upi'}
                    onChange={() => setPaymentMethod('upi')}
                    className="text-brand-500 focus:ring-brand-500"
                  />
                  <span className="text-xs font-semibold text-gray-800">UPI / Google Pay / PhonePe / Paytm</span>
                </label>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-gray-500 pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                <span>256-bit encrypted checkout with instant access.</span>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePay}
                  disabled={processing}
                  className="flex-1 py-3 px-4 bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-brand-500/20"
                >
                  {processing ? 'Authorizing Payment...' : `Pay ₹ ${price} via ${paymentMethod.toUpperCase()}`}
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-sm transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RentBuyModal;
