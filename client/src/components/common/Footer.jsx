import React from 'react';
import { Link } from 'react-router-dom';
import { Film, Headphones, ShieldCheck, Mail, Phone, Heart } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-darkNav-900 text-gray-400 text-xs">
      {/* Partner with us Banner */}
      <div className="bg-darkNav-800 border-b border-gray-800 py-6 px-4 md:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="w-12 h-12 rounded-xl bg-brand-500/20 text-brand-500 flex items-center justify-center flex-shrink-0">
              <Headphones className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">List Your Show & Experiences</h4>
              <p className="text-gray-400 text-xs mt-0.5">
                Got a show, event, activity or a great entertainment experience? Partner with CinePass today.
              </p>
            </div>
          </div>
          <button className="bg-brand-500 hover:bg-brand-600 text-white font-bold py-2.5 px-6 rounded-lg text-xs transition shadow-sm">
            Contact Today
          </button>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h5 className="text-white font-bold text-sm mb-3">Movies Now Showing</h5>
            <ul className="space-y-1.5">
              <li><Link to="/movie/872585" className="hover:text-white transition">Oppenheimer</Link></li>
              <li><Link to="/movie/976573" className="hover:text-white transition">Elemental</Link></li>
              <li><Link to="/movie/693134" className="hover:text-white transition">Dune: Part Two</Link></li>
              <li><Link to="/movie/346698" className="hover:text-white transition">Barbie</Link></li>
              <li><Link to="/movie/569094" className="hover:text-white transition">Spider-Man: Across Spider-Verse</Link></li>
            </ul>
          </div>

          <div>
            <h5 className="text-white font-bold text-sm mb-3">Events & Plays</h5>
            <ul className="space-y-1.5">
              <li><Link to="/plays" className="hover:text-white transition">Theatre & Drama</Link></li>
              <li><Link to="/plays" className="hover:text-white transition">Stand-up Comedy Specials</Link></li>
              <li><Link to="/plays" className="hover:text-white transition">Music Concerts & Arenas</Link></li>
              <li><Link to="/plays" className="hover:text-white transition">Creative Workshops</Link></li>
              <li><Link to="/plays" className="hover:text-white transition">Kids Learning Zones</Link></li>
            </ul>
          </div>

          <div>
            <h5 className="text-white font-bold text-sm mb-3">Popular Cities</h5>
            <ul className="space-y-1.5">
              <li><span className="hover:text-white cursor-pointer transition">Mumbai Cinemas</span></li>
              <li><span className="hover:text-white cursor-pointer transition">Delhi-NCR Theaters</span></li>
              <li><span className="hover:text-white cursor-pointer transition">Bengaluru Multiplexes</span></li>
              <li><span className="hover:text-white cursor-pointer transition">Hyderabad Large Screens</span></li>
              <li><span className="hover:text-white cursor-pointer transition">Chennai SPI Cinemas</span></li>
            </ul>
          </div>

          <div>
            <h5 className="text-white font-bold text-sm mb-3">Help & Support</h5>
            <ul className="space-y-2">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-brand-500" />
                <span>support@cinepass.com</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-brand-500" />
                <span>+91 1800 234 5678 (Toll Free)</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>100% Secure Checkout Guaranteed</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Divider & Copyright */}
        <div className="border-t border-gray-800 mt-10 pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-brand-500 flex items-center justify-center text-white font-black text-sm">
              C
            </div>
            <span className="text-white font-bold text-base">CinePass</span>
            <span className="text-gray-500 ml-2">Entertainment Simplified.</span>
          </div>

          <div className="flex items-center gap-6 text-gray-500">
            <span className="hover:text-gray-400 cursor-pointer">Terms of Service</span>
            <span className="hover:text-gray-400 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-gray-400 cursor-pointer">Security FAQs</span>
          </div>

          <p className="text-gray-500 text-[11px] text-center md:text-right">
            © {new Date().getFullYear()} CinePass Entertainment Ltd. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
