import React from 'react';

const Loader = ({ message = 'Loading entertainment...' }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] p-8">
      <div className="relative w-16 h-16">
        <div className="w-16 h-16 rounded-full border-4 border-gray-200 border-t-brand-500 animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl">🍿</span>
        </div>
      </div>
      <p className="mt-4 text-sm font-medium text-gray-600 animate-pulse">{message}</p>
    </div>
  );
};

export default Loader;
