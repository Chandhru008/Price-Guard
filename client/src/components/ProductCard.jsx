import React from 'react';
import { motion } from 'framer-motion';

const ProductCard = ({ product, onClick }) => {
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(price);
  };

  return (
    <motion.div 
      className="product-card" 
      whileHover={{ y: -5, boxShadow: '0 12px 30px rgba(0,0,0,0.1)' }}
      onClick={() => onClick(product.title)}
      style={{ cursor: 'pointer' }}
      title="Click to compare prices for this product"
    >
      <div className="product-card-image">
        <img 
          src={product.image} 
          alt={product.title} 
          loading="lazy" 
          onError={(e) => {
            e.target.onerror = null;
            e.target.parentElement.innerHTML = '<div style="font-size:3rem;opacity:0.3">📦</div>';
          }}
        />
      </div>
      <div className="product-card-category">{product.platform}</div>
      <div className="product-card-title">{product.title}</div>
      <div className="product-card-prices">
        <span className="product-card-current-price">{formatPrice(product.currentPrice)}</span>
        {product.originalPrice > product.currentPrice && (
          <span className="product-card-original-price">{formatPrice(product.originalPrice)}</span>
        )}
      </div>
      <div className="product-card-footer">
        <span 
          className="product-card-platform" 
          style={{ color: `var(--${product.platformSlug}-color, var(--text-tertiary))` }}
        >
          {product.platform}
        </span>
        {product.discount > 0 && (
          <span className="product-card-trend down">↓ {product.discount}% off</span>
        )}
      </div>
    </motion.div>
  );
};

export default ProductCard;
