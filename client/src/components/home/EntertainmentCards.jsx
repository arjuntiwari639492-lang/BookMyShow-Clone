import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const categories = [
  {
    title: 'Workshops & More',
    badge: '110+ Events',
    image: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTEwKyBFdmVudHM%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/workshop-and-more-web-collection-202211140440.png',
    link: '/plays?category=Workshops',
  },
  {
    title: 'Kids Zone',
    badge: '15+ Events',
    image: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTArIEV2ZW50cw%3D%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/kids-zone-collection-202211140440.png',
    link: '/plays?category=Kids',
  },
  {
    title: 'Comedy Shows',
    badge: '190+ Events',
    image: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTkwKyBFdmVudHM%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/comedy-shows-collection-202211140440.png',
    link: '/plays?category=Comedy',
  },
  {
    title: 'Music Shows',
    badge: '120+ Events',
    image: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTIwKyBFdmVudHM%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/music-shows-collection-202211140440.png',
    link: '/plays?category=Music',
  },
  {
    title: 'Theatre Shows',
    badge: '125+ Events',
    image: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTI1KyBFdmVudHM%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/theatre-shows-collection-202211140440.png',
    link: '/plays?category=Theatre',
  },
  {
    title: 'Upskill Workshops',
    badge: '25+ Events',
    image: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTArIEV2ZW50cw%3D%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/upskill-collection-202211140440.png',
    link: '/plays?category=Workshops',
  },
  {
    title: 'Interactive Games',
    badge: '10+ Events',
    image: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTAgRXZlbnRz,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/interactive-games-collection-202211140440.png',
    link: '/plays',
  },
  {
    title: 'Adventure & Fun',
    badge: '40+ Events',
    image: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-NDArIEV2ZW50cw%3D%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/adventure-fun-collection-202211140440.png',
    link: '/plays',
  },
];

const EntertainmentCards = () => {
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollAmount = clientWidth * 0.75;
      scrollRef.current.scrollTo({
        left: direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section className="my-8 max-w-7xl mx-auto px-4 md:px-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 tracking-tight">
            The Best of Entertainment
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">Explore popular categories and weekend specials</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => scroll('left')}
            className="p-1.5 rounded-full bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 shadow-sm transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scroll('right')}
            className="p-1.5 rounded-full bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 shadow-sm transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Row */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth py-1"
      >
        {categories.map((cat, idx) => (
          <Link
            key={idx}
            to={cat.link}
            className="flex-shrink-0 w-44 md:w-56 group rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 transform hover:-translate-y-1"
          >
            <img
              src={cat.image}
              alt={cat.title}
              className="w-full h-auto object-cover rounded-xl"
              onError={(e) => {
                e.target.src = 'https://via.placeholder.com/280x280?text=Entertainment';
              }}
            />
          </Link>
        ))}
      </div>
    </section>
  );
};

export default EntertainmentCards;
