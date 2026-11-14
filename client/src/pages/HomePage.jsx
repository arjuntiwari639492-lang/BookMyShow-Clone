import React, { useEffect, useState } from 'react';
import HeroBannerSlider from '../components/home/HeroBannerSlider';
import EntertainmentCards from '../components/home/EntertainmentCards';
import MovieSlider from '../components/home/MovieSlider';
import PremiereBanner from '../components/home/PremiereBanner';
import Loader from '../components/common/Loader';
import { api } from '../services/api';

const HomePage = () => {
  const [banners, setBanners] = useState([]);
  const [recommendedMovies, setRecommendedMovies] = useState([]);
  const [premiereMovies, setPremiereMovies] = useState([]);
  const [upcomingMovies, setUpcomingMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [bannerRes, recRes, premRes, upcRes] = await Promise.all([
          api.getHeroBanners(),
          api.getMovies('recommended'),
          api.getMovies('premiere'),
          api.getMovies('upcoming'),
        ]);

        setBanners(bannerRes.results || []);
        setRecommendedMovies(recRes.results || []);
        setPremiereMovies(premRes.results || []);
        setUpcomingMovies(upcRes.results || []);
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <Loader message="Curating today's best cinema & entertainment..." />;
  }

  return (
    <div className="pb-16">
      {/* 1. Hero Carousel */}
      <HeroBannerSlider banners={banners} />

      {/* 2. Best of Entertainment Cards */}
      <EntertainmentCards />

      {/* 3. Recommended Movies */}
      <MovieSlider
        title="Recommended Movies"
        subtitle="Popular blockbusters trending right now"
        movies={recommendedMovies}
      />

      {/* 4. Premieres Section (Dark Theme with RuPay Banner) */}
      <PremiereBanner movies={premiereMovies} />

      {/* 5. Online Streaming & Upcoming Highlights */}
      <MovieSlider
        title="Upcoming Releases & Online Events"
        subtitle="Exclusive films and digital festival streams coming soon"
        movies={upcomingMovies}
        seeAllLink="/plays"
      />
    </div>
  );
};

export default HomePage;
