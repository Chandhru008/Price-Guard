import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import LoadingOverlay from '../components/LoadingOverlay';
import ProductCard from '../components/ProductCard';
import { PriceAnalyzer } from '../utils/priceAnalyzer';
import { 
  TrendingDown, TrendingUp, Info, AlertCircle, ShoppingCart, 
  Target, BarChart3, BrainCircuit, Bell 
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const SearchPage = () => {
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  const query = searchParams.get('q');

  useEffect(() => {
    if (query) {
      performSearch(query);
    }
  }, [query]);

  const performSearch = async (searchTerm) => {
    setLoading(true);
    setError(null);
    setLoadingStep(0);

    // Simulate step progress for better UX
    const stepInterval = setInterval(() => {
      setLoadingStep(prev => (prev < 4 ? prev + 1 : prev));
    }, 1500);

    try {
      const isUrl = searchTerm.startsWith('http');
      const endpoint = isUrl ? '/api/product/detail' : '/api/search';
      const params = isUrl ? { url: searchTerm } : { q: searchTerm };
      
      const response = await axios.get(endpoint, { params });
      setResults(response.data);
      clearInterval(stepInterval);
      setLoadingStep(4);
      setTimeout(() => setLoading(false), 500);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch prices. Please try again.");
      setLoading(false);
      clearInterval(stepInterval);
    }
  };

  if (loading) return <LoadingOverlay active={true} currentStep={loadingStep} />;
  if (error) return (
    <div className="container" style={{ padding: '100px 20px', textAlign: 'center' }}>
      <AlertCircle size={48} color="#ef4444" style={{ marginBottom: '20px' }} />
      <h2>{error}</h2>
      <button onClick={() => navigate('/')} className="btn btn-primary" style={{ marginTop: '20px' }}>Back to Home</button>
    </div>
  );
  if (!results || !results.product) return (
    <div className="container" style={{ padding: '100px 20px', textAlign: 'center', minHeight: '80vh' }}>
      <Info size={48} color="#64748b" style={{ marginBottom: '20px' }} />
      <h2 style={{ color: 'white' }}>No product details found.</h2>
      <button onClick={() => navigate('/')} className="btn btn-primary" style={{ marginTop: '20px' }}>Try another search</button>
    </div>
  );
  
  const { product, products = [] } = results;
  if (!product.platforms || product.platforms.length === 0) return (
    <div className="container" style={{ padding: '100px 20px', textAlign: 'center', minHeight: '80vh' }}>
      <AlertCircle size={48} color="#ef4444" style={{ marginBottom: '20px' }} />
      <h2 style={{ color: 'white' }}>No local prices available for this item.</h2>
      <button onClick={() => navigate('/')} className="btn btn-primary" style={{ marginTop: '20px' }}>Try another search</button>
    </div>
  );

  const best = product.platforms.reduce((b, p) => (!b || p.currentPrice < b.currentPrice) ? p : b, product.platforms[0]);
  const worst = product.platforms.reduce((w, p) => (!w || p.currentPrice > w.currentPrice) ? p : w, product.platforms[0]);
  const savings = worst.currentPrice - best.currentPrice;

  // Analysis Logic
  const prediction = PriceAnalyzer.predictPrice(best.history || [], 14);
  const insights = [];
  const savingsPct = ((savings / worst.currentPrice) * 100).toFixed(1);
  
  if (savingsPct > 12) insights.push({ type: 'pro', icon: '💰', text: `Huge price gap! Save ₹${savings.toLocaleString()} by choosing ${best.name}.` });
  if (best.discount > 25) insights.push({ type: 'pro', icon: '🔥', text: `Massive ${best.discount}% discount currently active on ${best.name}.` });
  if (prediction.trend === 'down') insights.push({ type: 'pro', icon: '📉', text: `AI predicts a further drop of ₹${Math.abs(best.currentPrice - prediction.predictedPrice).toLocaleString()} soon.` });
  if (prediction.trend === 'up') insights.push({ type: 'con', icon: '📈', text: `Price is trending up. Buy now to avoid paying more later.` });

  // Chart Data
  const chartData = {
    labels: (best.history || []).map(h => h.date),
    datasets: product.platforms.map((p, i) => ({
      label: p.name,
      data: (p.history || []).map(h => h.price),
      borderColor: i === 0 ? '#3b82f6' : i === 1 ? '#ef4444' : '#10b981',
      backgroundColor: 'transparent',
      tension: 0.4,
      borderWidth: 2,
      pointRadius: 0
    }))
  };

  return (
    <div className="product-section" style={{ display: 'block' }}>
      <div className="container">
        
        {/* Product Header */}
        <div className="product-header">
          <div className="product-image-container">
            <img src={product.image} alt={product.name} />
          </div>
          <div className="product-info">
            <span className="product-category">{results.category || 'Product'}</span>
            <h1 className="product-title">{product.name}</h1>
            <div className="product-best-price">
              <span className="best-price-label">Best Price Found</span>
              <div className="best-price-value text-gradient">₹{best.currentPrice.toLocaleString()}</div>
              <div className="best-price-platform">
                ✓ on {best.name}
                {savings > 0 && ` • Save ₹${savings.toLocaleString()} vs ${worst.name}`}
              </div>
            </div>
            <div className="product-actions" style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <button className="btn btn-success" onClick={() => window.open(best.url, '_blank')}>
                <ShoppingCart size={18} /> Buy on {best.name}
              </button>
              <button className="btn btn-primary">
                <Target size={18} /> Track Price
              </button>
            </div>
          </div>
        </div>

        {/* Comparison Cards */}
        <div className="comparison-section">
          <div className="section-header">
            <h2 className="section-title"><span className="icon">💰</span> Price Comparison</h2>
          </div>
          <div className="comparison-grid">
            {product.platforms.map((p, i) => (
              <div key={i} className={`price-card ${p.currentPrice === best.currentPrice ? 'best-deal' : ''}`}>
                <div className="card-platform">
                  <span className={`card-platform-name ${p.slug}`}>{p.name}</span>
                  <span className={`card-availability ${p.availability}`}>
                    {p.availability === 'in-stock' ? 'In Stock' : 'Limited'}
                  </span>
                </div>
                <div className="card-price">₹{p.currentPrice.toLocaleString()}</div>
                {p.originalPrice > p.currentPrice && (
                  <div className="card-original-price">MRP: ₹{p.originalPrice.toLocaleString()}</div>
                )}
                <a href={p.url} target="_blank" className="card-visit-btn">Visit {p.name} →</a>
              </div>
            ))}
          </div>
        </div>

        {/* Chart */}
        <div className="chart-section" style={{ background: 'white', borderRadius: '16px', padding: '30px', border: '1px solid #e2e8f0', marginBottom: '40px' }}>
          <h2 className="section-title"><BarChart3 size={20} /> 30-Day Price Trend</h2>
          <div style={{ height: '350px', marginTop: '20px' }}>
            <Line 
              data={chartData} 
              options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} 
            />
          </div>
        </div>

        {/* AI Analysis */}
        <div className="analysis-section">
          <div className="section-header">
            <h2 className="section-title"><BrainCircuit size={20} /> AI Price Analysis</h2>
          </div>
          <div className="analysis-grid">
            <div className="analysis-card prediction-card">
              <h3>Future Prediction</h3>
              <div className="prediction-value text-gradient">₹{prediction.predictedPrice.toLocaleString()}</div>
              <p>AI predicts a 14-day trend: <strong>{prediction.trend.toUpperCase()}</strong></p>
            </div>
            <div className="analysis-card" style={{ gridColumn: 'span 2' }}>
              <h3>Smart Insights</h3>
              <div className="insights-list">
                {insights.map((ins, i) => (
                  <div key={i} className={`insight-item ${ins.type}`}>
                    <span className="insight-icon">{ins.icon}</span>
                    <span className="insight-text">{ins.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Similar Products */}
        <div className="products-grid-section">
          <div className="section-header">
            <h2 className="section-title"><Info size={20} /> Similar Results Found</h2>
          </div>
          <div className="products-grid">
            {products.slice(0, 8).map((p, i) => (
              <ProductCard key={i} product={p} onClick={(q) => navigate(`/search?q=${encodeURIComponent(q)}`)} />
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

export default SearchPage;
