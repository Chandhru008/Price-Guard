import React from 'react';
import Hero from '../components/Hero';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const HomePage = () => {
    const navigate = useNavigate();

    const handleQuickSearch = (term) => {
        navigate(`/search?q=${encodeURIComponent(term)}`);
    };

    const topProducts = [
        {
            title: "Dot & Key Caramel Strawberry Dew Tinted...",
            price: "₹483",
            badge: "✨ Lowest Price Alert",
            badgeColor: "#ef4444",
            badgeBg: "#fef2f2",
            image: "img/dot_and_key.png",
            query: "Dot & Key Tinted",
            tag: "Best Deal",
            tagColor: "#166534",
            tagBg: "#dcfce7"
        },
        {
            title: "Samsung Galaxy Tab S10 FE 5G",
            price: "₹43,999",
            badge: "⬇️ Price Dropped",
            badgeColor: "#3b82f6",
            badgeBg: "#eff6ff",
            image: "img/samsung_tab.png",
            query: "Samsung Galaxy Tab S10 FE 5G",
            tag: "Trending",
            tagColor: "#4b5563",
            tagBg: "#f3f4f6"
        },
        {
            title: "Apple iPhone 15 (128 GB)",
            price: "₹65,900",
            badge: "⏱️ Limited Time Deal",
            badgeColor: "#8b5cf6",
            badgeBg: "#f5f3ff",
            image: "img/iphone_15.png",
            query: "Apple iPhone 15 (128 GB)",
            tag: "Popular",
            tagColor: "#4b5563",
            tagBg: "#f3f4f6"
        }
    ];

    const categories = [
        { name: 'Conditioners', icon: '🧴' },
        { name: 'Face Moisturizers', icon: '🧴' },
        { name: 'Face Serums', icon: '🧪' },
        { name: 'Face Wash', icon: '🧼' },
        { name: 'Shampoos', icon: '🧴' },
        { name: 'Sunscreens', icon: '☀️' },
        { name: 'Colognes', icon: '💎' },
        { name: 'Electric Trimmers', icon: '🪒' },
        { name: 'Sheet Masks', icon: '🎭' }
    ];

    return (
        <div className="home-page">
            <Hero />

            {/* Top Researched Products */}
            <section className="section flash-white-section" style={{ backgroundColor: '#ffffff', color: '#1a1a1a', padding: '60px 20px' }}>
                <div className="container" style={{ maxWidth: '1100px', margin: '0 auto' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                        <div>
                            <h2 style={{ fontFamily: 'serif', fontSize: '2rem', fontWeight: 600, marginBottom: '8px', color: '#1a1a1a' }}>Top Researched Products</h2>
                            <p style={{ color: '#7a7a7a', fontSize: '0.95rem' }}>Most searched products by our users</p>
                        </div>
                        <button style={{ border: '1px solid #e0e0e0', background: '#f9f9f9', borderRadius: '50%', width: '40px', height: '40px', cursor: 'pointer', color: '#1a1a1a', fontWeight: 'bold', fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>&gt;</button>
                    </div>

                    <div className="flash-card-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                        {topProducts.map((p, i) => (
                            <motion.div 
                                key={i}
                                className="flash-card"
                                whileHover={{ y: -6, boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}
                                onClick={() => handleQuickSearch(p.query)}
                                style={{
                                    textDecoration: 'none',
                                    border: '1px solid #f0f0f0',
                                    borderRadius: '12px',
                                    padding: '20px',
                                    backgroundColor: 'white',
                                    boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
                                    cursor: 'pointer'
                                }}
                            >
                                <div style={{ fontSize: '0.8rem', color: p.badgeColor, marginBottom: '12px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px', background: p.badgeBg, padding: '4px 8px', borderRadius: '4px' }}>{p.badge}</div>
                                <div style={{ textAlign: 'center', height: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <img src={p.image} style={{ maxHeight: '140px', objectFit: 'contain' }} alt={p.title} />
                                </div>
                                <div style={{ fontSize: '1rem', fontWeight: 500, height: '48px', marginTop: '16px', overflow: 'hidden', color: '#1a1a1a', lineHeight: 1.4 }}>{p.title}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
                                    <div style={{ fontWeight: 600, fontSize: '1.05rem', color: '#1a1a1a' }}>{p.price}</div>
                                    <div style={{ background: p.tagBg, color: p.tagColor, padding: '4px 10px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 600 }}>{p.tag}</div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section className="how-it-works-section" id="popularSection">
                <div className="container">
                    <div className="section-header" style={{ justifyContent: 'center', textAlign: 'center', flexDirection: 'column', gap: '8px', marginBottom: '48px' }}>
                        <p style={{ color: '#3b82f6', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '2px' }}>How It Works</p>
                        <h2 style={{ fontSize: '2.2rem', fontWeight: 700, color: 'white', lineHeight: 1.2 }}>Find the Best Deal in <span style={{ background: 'linear-gradient(135deg,#60a5fa,#a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>3 Simple Steps</span></h2>
                    </div>
                    <div className="how-steps-grid">
                        <div className="how-step-card">
                            <div className="how-step-number">01</div>
                            <div className="how-step-icon">🔍</div>
                            <h3 className="how-step-title">Search Any Product</h3>
                            <p className="how-step-desc">Just type a product name or paste a URL from any e-commerce site.</p>
                        </div>
                        <div className="how-step-card">
                            <div className="how-step-number">02</div>
                            <div className="how-step-icon">⚡</div>
                            <h3 className="how-step-title">Real-Time Scraping</h3>
                            <p className="how-step-desc">We scan Amazon, Flipkart, Croma, Reliance Digital & more in under a second.</p>
                        </div>
                        <div className="how-step-card">
                            <div className="how-step-number">03</div>
                            <div className="how-step-icon">🧠</div>
                            <h3 className="how-step-title">AI-Powered Insights</h3>
                            <p className="how-step-desc">Get price predictions, deal scores, 30-day price history & smart recommendations.</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default HomePage;
