import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Lock, Mail, User, Phone, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const AuthModal = () => {
  const { isAuthModalOpen, setIsAuthModalOpen, login, register, logout } = useAuth();
  const navigate = useNavigate();
  const [loginRole, setLoginRole] = useState('customer'); // 'customer' | 'admin'
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (loginRole === 'admin') {
        if (!formData.email || !formData.password) {
          setError('Please enter admin email and password.');
          setLoading(false);
          return;
        }
        const res = await login(formData.email, formData.password);
        if (res?.user?.role !== 'admin') {
          logout();
          setIsAuthModalOpen(true);
          setError('Access denied: This account does not have administrator privileges.');
          setLoading(false);
          return;
        }
        navigate('/admin/dashboard');
      } else if (isRegisterMode) {
        if (!formData.name || !formData.email || !formData.password) {
          setError('Please fill in all required fields.');
          setLoading(false);
          return;
        }
        await register(formData.name, formData.email, formData.password, formData.phone);
      } else {
        if (!formData.email || !formData.password) {
          setError('Please enter both email and password.');
          setLoading(false);
          return;
        }
        await login(formData.email, formData.password);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-darkNav-800 to-darkNav-900 text-white p-6 pb-8">
          <button
            onClick={() => setIsAuthModalOpen(false)}
            className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-white rounded-full bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center font-black text-white text-lg">
              C
            </span>
            <span className="text-xl font-black tracking-wide text-white">CinePass</span>
          </div>
          <h2 className="text-2xl font-bold">
            {loginRole === 'admin'
              ? 'Admin Portal Sign In'
              : isRegisterMode
              ? 'Create an Account'
              : 'Welcome to CinePass'}
          </h2>
          <p className="text-xs text-gray-300 mt-1">
            {loginRole === 'admin'
              ? 'Sign in with administrator credentials to manage shows, theaters, and bookings.'
              : 'Unlock seamless movie bookings, exclusive event passes, and digital tickets.'}
          </p>
        </div>

        {/* Content */}
        <div className="p-6 -mt-3 bg-white rounded-t-2xl">
          {/* Customer / Admin Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-xl mb-4">
            <button
              type="button"
              onClick={() => {
                setLoginRole('customer');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition ${
                loginRole === 'customer'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Customer Login</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginRole('admin');
                setIsRegisterMode(false);
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition ${
                loginRole === 'admin'
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Login</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {loginRole === 'customer' && isRegisterMode && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Arjun Sharma"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Phone (Optional)</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-white font-bold rounded-xl text-sm transition shadow-md shadow-brand-500/25 mt-2"
            >
              {loading
                ? 'Please wait...'
                : loginRole === 'admin'
                ? 'Sign In to Admin Portal'
                : isRegisterMode
                ? 'Create CinePass Account'
                : 'Sign In'}
            </button>
          </form>

          {/* Toggle Register / Login */}
          {loginRole === 'customer' && (
            <div className="mt-5 text-center text-xs text-gray-500">
              {isRegisterMode ? (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => { setIsRegisterMode(false); setError(''); }}
                    className="font-bold text-brand-600 hover:underline"
                  >
                    Sign In
                  </button>
                </>
              ) : (
                <>
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => { setIsRegisterMode(true); setError(''); }}
                    className="font-bold text-brand-600 hover:underline"
                  >
                    Register here
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
