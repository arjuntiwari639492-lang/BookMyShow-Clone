import React from 'react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import CityModal from '../components/common/CityModal';
import AuthModal from '../components/common/AuthModal';

const MainLayout = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 text-gray-900 font-sans">
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
      <CityModal />
      <AuthModal />
    </div>
  );
};

export default MainLayout;
