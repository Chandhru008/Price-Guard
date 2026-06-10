import React, { useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const Hero = () => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query)}`);
    }
  };

  return (
    <section className="hero flash-hero">
      <div className="hero-mesh">
        <div className="mesh-orb mesh-orb-1"></div>
        <div className="mesh-orb mesh-orb-2"></div>
        <div className="mesh-orb mesh-orb-3"></div>
      </div>
      <div className="hero-grid-overlay"></div>
      
      <div className="hero-inner">
        <motion.div 
          className="hero-badge-pill"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="badge-pulse"></span>
          <span>AI-Powered Price Intelligence</span>
        </motion.div>

        <motion.h1 
          className="hero-title"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          We analyze thousands of prices so <span className="hero-title-gradient">you don't have to</span>
        </motion.h1>

        <motion.p 
          className="hero-subtitle"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          PriceGuard instantly scrapes Amazon, Flipkart, Croma, Reliance Digital & more — delivering the best deal in seconds with AI-powered insights.
        </motion.p>

        <motion.div 
          className="hero-search-wrapper"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <form className="hero-search-bar" onSubmit={handleSearch}>
            <Search className="hero-search-icon" size={20} color="#60a5fa" />
            <input 
              type="text" 
              placeholder="Search any product or paste a URL..." 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
            <button type="submit" className="hero-search-btn">
              <ArrowRight size={18} />
            </button>
          </form>
        </motion.div>

        <motion.div 
          className="hero-stats"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="hero-stat-item">
            <div className="stat-number">7+</div>
            <div className="stat-label">Platforms Scanned</div>
          </div>
          <div className="hero-stat-divider"></div>
          <div className="hero-stat-item">
            <div className="stat-number">&lt;0.5s</div>
            <div className="stat-label">Live Scraping</div>
          </div>
          <div className="hero-stat-divider"></div>
          <div className="hero-stat-item">
            <div className="stat-number">AI</div>
            <div className="stat-label">Price Prediction</div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
