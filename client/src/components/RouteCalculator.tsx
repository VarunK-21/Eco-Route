import React, { useState } from 'react';
import './RouteCalculator.css';

interface RouteCalculatorProps {
  onDistanceCalculate: (distance: number) => void;
  isLoading: boolean;
}

const RouteCalculator: React.FC<RouteCalculatorProps> = ({ 
  onDistanceCalculate, 
  isLoading 
}) => {
  const [distance, setDistance] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dist = parseFloat(distance);
    if (dist > 0) {
      onDistanceCalculate(dist);
    }
  };

  const handleQuickSelect = (dist: number) => {
    setDistance(dist.toString());
    onDistanceCalculate(dist);
  };

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">
        Enter Your Journey Distance
      </h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Distance (kilometers)
          </label>
          <input
            type="number"
            className="input"
            placeholder="Enter distance in km"
            value={distance}
            onChange={(e) => setDistance(e.target.value)}
            min="0.1"
            step="0.1"
            required
          />
        </div>
        
        <button
          type="submit"
          className="btn btn-primary w-full"
          disabled={isLoading || !distance}
        >
          {isLoading ? (
            <>
              <div className="loading-spinner mr-2"></div>
              Calculating...
            </>
          ) : (
            'Calculate Emissions'
          )}
        </button>
      </form>
      
      <div className="quick-select">
        <p className="text-sm text-gray-600 mb-3">Quick select common distances:</p>
        <div className="quick-buttons">
          <button
            type="button"
            className="quick-btn"
            onClick={() => handleQuickSelect(5)}
          >
            5 km
          </button>
          <button
            type="button"
            className="quick-btn"
            onClick={() => handleQuickSelect(10)}
          >
            10 km
          </button>
          <button
            type="button"
            className="quick-btn"
            onClick={() => handleQuickSelect(25)}
          >
            25 km
          </button>
          <button
            type="button"
            className="quick-btn"
            onClick={() => handleQuickSelect(50)}
          >
            50 km
          </button>
        </div>
      </div>
      
      <div className="info-box">
        <div className="info-item">
          <span className="info-icon">🚶</span>
          <div>
            <div className="info-title">Walking (5 km/h)</div>
            <div className="info-desc">0 g CO₂/km</div>
          </div>
        </div>
        <div className="info-item">
          <span className="info-icon">🚲</span>
          <div>
            <div className="info-title">Cycling (15 km/h)</div>
            <div className="info-desc">0 g CO₂/km</div>
          </div>
        </div>
        <div className="info-item">
          <span className="info-icon">🚌</span>
          <div>
            <div className="info-title">Public Bus</div>
            <div className="info-desc">89 g CO₂/km</div>
          </div>
        </div>
        <div className="info-item">
          <span className="info-icon">🚗</span>
          <div>
            <div className="info-title">Average Car</div>
            <div className="info-desc">120 g CO₂/km</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RouteCalculator;


