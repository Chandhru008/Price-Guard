import React from 'react';
import { motion } from 'framer-motion';

const LoadingOverlay = ({ active, currentStep = 0 }) => {
  if (!active) return null;

  const steps = [
    "Analyzing product URL...",
    "Fetching prices from Amazon...",
    "Scanning Flipkart, Croma & more...",
    "Analyzing price history...",
    "Generating AI insights..."
  ];

  return (
    <div className="loading-overlay active" style={{ display: 'flex' }}>
      <div className="loading-content">
        <motion.div 
          className="loading-logo-pulse"
          animate={{ scale: [1, 1.15, 1], opacity: [1, 0.8, 1] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <span>🛡️</span>
        </motion.div>
        
        <div className="loading-text">Scanning the best prices for you...</div>
        
        <div className="loading-progress-bar">
          <motion.div 
            className="loading-progress-fill"
            initial={{ width: "0%" }}
            animate={{ width: "95%" }}
            transition={{ duration: 12, ease: "easeInOut" }}
          ></motion.div>
        </div>

        <div className="loading-steps">
          {steps.map((step, index) => {
            const isDone = index < currentStep;
            const isActive = index === currentStep;
            return (
              <div key={index} className={`loading-step ${isDone ? 'done' : isActive ? 'active' : ''}`}>
                <span className="step-icon">
                  {isDone ? '✓' : isActive ? '●' : '○'}
                </span>
                <span className="step-text">{step}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LoadingOverlay;
