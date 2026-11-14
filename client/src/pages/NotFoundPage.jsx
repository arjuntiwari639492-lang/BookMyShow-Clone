import React from 'react';
import { Link } from 'react-router-dom';
import { Film, Home, ArrowLeft } from 'lucide-react';

const NotFoundPage = () => {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-20 h-20 rounded-2xl bg-brand-50 text-brand-500 flex items-center justify-center mb-6 shadow-inner">
        <Film className="w-10 h-10" />
      </div>
      <span className="text-brand-500 font-extrabold text-xs uppercase tracking-widest">
        Error 404
      </span>
      <h1 className="text-3xl sm:text-5xl font-black text-gray-900 mt-2 mb-3">
        Page Not Found
      </h1>
      <p className="text-sm text-gray-500 max-w-md leading-relaxed mb-8">
        The show, movie, or page you were looking for seems to have left the cinema hall or moved to another screen.
      </p>

      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-bold rounded-xl text-xs transition shadow-md shadow-brand-500/25 flex items-center gap-2"
        >
          <Home className="w-4 h-4" />
          <span>Back to Homepage</span>
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
