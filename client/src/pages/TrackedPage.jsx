import React from 'react';
import { useProducts } from '../context/ProductContext';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import { useNavigate, Link } from 'react-router-dom';
import { Bookmark, ShoppingBag, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

const TrackedPage = () => {
  const { trackedProducts, removeTracked } = useProducts();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="container" style={{ padding: '120px 20px', textAlign: 'center' }}>
        <Bookmark size={48} color="#64748b" style={{ marginBottom: '20px' }} />
        <h2>Login to track products</h2>
        <p style={{ color: '#64748b', margin: '12px 0 24px' }}>Save products to get notified when prices drop.</p>
        <Link to="/auth" className="btn btn-primary">Login Now</Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '40px 20px 80px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '40px' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 700 }}>Your Tracked Products</h1>
          <p style={{ color: '#64748b', marginTop: '4px' }}>{trackedProducts.length} items being monitored</p>
        </div>
        <button onClick={() => navigate('/')} className="btn btn-secondary" style={{ height: '44px' }}>
          <ArrowLeft size={18} /> New Search
        </button>
      </div>

      {trackedProducts.length === 0 ? (
        <div style={{ background: 'white', padding: '60px', borderRadius: '16px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
          <ShoppingBag size={48} color="#e2e8f0" style={{ marginBottom: '20px' }} />
          <h3>No tracked products yet</h3>
          <p style={{ color: '#64748b', margin: '12px 0 24px' }}>Search for a product and click "Track" to add it here.</p>
          <button onClick={() => navigate('/')} className="btn btn-primary">Start Browsing</button>
        </div>
      ) : (
        <div className="products-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
          {trackedProducts.map((p, i) => (
            <div key={i} style={{ position: 'relative' }}>
              <ProductCard 
                product={{
                  title: p.title,
                  image: p.image,
                  platform: p.platform,
                  currentPrice: p.currentPrice,
                  originalPrice: p.originalPrice,
                  platformSlug: p.platformSlug,
                  discount: p.discount
                }}
                onClick={(q) => navigate(`/search?q=${encodeURIComponent(q)}`)}
              />
              <button 
                onClick={(e) => { e.stopPropagation(); removeTracked(p.id); }}
                style={{ 
                  position: 'absolute', top: '10px', right: '10px', 
                  background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', 
                  border: 'none', borderRadius: '50%', width: '32px', height: '32px',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
                title="Remove from tracking"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TrackedPage;
