import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, User, LogOut, ChevronDown, Menu } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const [dropdownActive, setDropdownActive] = useState(false);
  const location = useLocation();

  const scrollTo = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className="navbar" id="navbar">
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/" className="nav-brand" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="logo-icon">🛡️</div>
          <span style={{ color: 'white', fontSize: '1.25rem', fontWeight: 700 }}>
            Price<span className="text-gradient">Guard</span>
          </span>
        </Link>

        <ul className="nav-links">
          <li>
            <Link to="/" className={location.pathname === '/' ? 'active' : ''}>Home</Link>
          </li>
          <li>
            <Link to="/#popularSection" onClick={() => scrollTo('popularSection')}>Products</Link>
          </li>
          <li>
            <Link to="/tracked" className={location.pathname === '/tracked' ? 'active' : ''}>Tracked</Link>
          </li>
        </ul>

        <div className="nav-actions">
          {!user ? (
            <Link to="/auth" className="nav-login-btn">
              <span>👤</span> Login / Sign Up
            </Link>
          ) : (
            <div className="user-menu" style={{ position: 'relative' }}>
              <div 
                className="user-menu-trigger" 
                onClick={() => setDropdownActive(!dropdownActive)}
                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <div className="user-avatar">{user.name.charAt(0).toUpperCase()}</div>
                <span className="user-name">{user.name.split(' ')[0]}</span>
                <ChevronDown size={14} color="#64748b" />
              </div>

              {dropdownActive && (
                <div className="user-dropdown active" style={{ position: 'absolute', right: 0, top: '100%', marginTop: '10px' }}>
                  <div className="user-dropdown-header">
                    <div className="user-dropdown-name">{user.name}</div>
                    <div className="user-dropdown-email">{user.email}</div>
                  </div>
                  <Link to="/tracked" className="user-dropdown-item" style={{ textDecoration: 'none' }} onClick={() => setDropdownActive(false)}>
                    <span>📌</span> My Tracked Products
                  </Link>
                  <button className="user-dropdown-item danger" onClick={() => { logout(); setDropdownActive(false); }}>
                    <span>🚪</span> Logout
                  </button>
                </div>
              )}
            </div>
          )}
          <button className="mobile-menu-btn" style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
            <Menu size={24} />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
