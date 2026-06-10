import React from 'react';
import { Globe, Mail, Heart } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <div className="footer-logo">🛡️ <span>Price<strong>Guard</strong></span></div>
            <p className="footer-tagline">India's smartest price comparison engine. Powered by AI.</p>
          </div>
          <div className="footer-link-group">
            <h4>Product</h4>
            <a href="#">Price Tracker</a>
            <a href="#">Compare Prices</a>
            <a href="#">Price Alerts</a>
          </div>
          <div className="footer-link-group">
            <h4>Platforms</h4>
            <a href="#">Amazon</a>
            <a href="#">Flipkart</a>
            <a href="#">Croma</a>
          </div>
          <div className="footer-link-group">
            <h4>Legal</h4>
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
            <a href="#">Contact Us</a>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="footer-copyright">© 2026 PriceGuard. Built with <Heart size={14} color="#ef4444" fill="#ef4444" style={{ display: 'inline', verticalAlign: 'middle' }} /> for smarter shopping.</div>
          <div className="footer-social">
            <a href="#" aria-label="Website"><Globe size={18} /></a>
            <a href="#" aria-label="Contact"><Mail size={18} /></a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
