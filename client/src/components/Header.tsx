import React from 'react';
import './Header.css';

const Header: React.FC = () => {
  return (
    <header className="header">
      <div className="header-container">
        <div className="logo">
          <div className="logo-icon">🌱</div>
          <div className="logo-text">
            <h1>Eco-Route</h1>
            <span>Eco-Friendly Travel</span>
          </div>
        </div>
        
        <nav className="nav">
          <a href="#calculator" className="nav-link">Calculator</a>
          <a href="#comparison" className="nav-link">Comparison</a>
          <a href="#about" className="nav-link">About</a>
        </nav>
      </div>
    </header>
  );
};

export default Header;