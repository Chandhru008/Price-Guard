import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProductProvider } from './context/ProductContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ChatWidget from './components/ChatWidget';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import TrackedPage from './pages/TrackedPage';
import AuthPage from './pages/AuthPage';
import './App.css';
import './Auth.css';
import './Chat.css';

function App() {
  return (
    <Router>
      <AuthProvider>
        <ProductProvider>
          <div className="app-container">
            <Navbar />
            <main>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/tracked" element={<TrackedPage />} />
                <Route path="/auth" element={<AuthPage />} />
              </Routes>
            </main>
            <ChatWidget />
            <Footer />
          </div>
        </ProductProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
