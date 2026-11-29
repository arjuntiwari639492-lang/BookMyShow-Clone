import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, LogIn, ArrowLeft } from 'lucide-react';

const AdminRoute = ({ children }) => {
  const { user, loading, isAuthenticated, setIsAuthModalOpen } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-2xl shadow-xl text-center border border-gray-100">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Admin Portal Authentication Required</h2>
        <p className="text-sm text-gray-600 mb-6">
          You must sign in with an administrator account to access the CinePass management console.
        </p>
        <button
          onClick={() => setIsAuthModalOpen(true)}
          className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md transition flex items-center justify-center gap-2"
        >
          <LogIn className="w-4 h-4" />
          <span>Sign In as Admin</span>
        </button>
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-2xl shadow-xl text-center border border-red-100">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Access Denied</h2>
        <p className="text-sm text-gray-600 mb-6">
          Your account (<strong>{user.email}</strong>) does not have administrator privileges. Only system administrators can access this area.
        </p>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => setIsAuthModalOpen(true)}
            className="w-full py-2 px-4 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-semibold transition"
          >
            Switch to Admin Account
          </button>
          <a
            href="/"
            className="w-full py-2 px-4 text-gray-500 hover:text-gray-800 text-xs font-medium transition flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Customer Storefront</span>
          </a>
        </div>
      </div>
    );
  }

  return children;
};

export default AdminRoute;
