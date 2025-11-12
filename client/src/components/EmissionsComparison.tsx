import React from 'react';
import './EmissionsComparison.css';

interface ComparisonResult {
  mode: string;
  name: string;
  emissionFactor: number;
  description: string;
  timeMinutes: number;
  cost: number;
  totalEmissions: number;
  ecoScore: number;
  savings: number;
}

interface Vehicle {
  make: string;
  model: string;
  year: number;
  fuelType: string;
  emissionFactor: number;
}

interface EmissionsComparisonProps {
  comparisons: ComparisonResult[];
  selectedVehicle: Vehicle | null;
}

const EmissionsComparison: React.FC<EmissionsComparisonProps> = ({ 
  comparisons, 
  selectedVehicle 
}) => {
  const getModeIcon = (mode: string) => {
    switch (mode) {
      case 'walking': return '🚶';
      case 'bicycle': return '🚲';
      case 'train': return '🚆';
      case 'bus': return '🚌';
      case 'motorcycle': return '🏍️';
      case 'car': return '🚗';
      default: return '🚀';
    }
  };

  const getEcoScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    if (score >= 50) return 'text-orange-600';
    return 'text-red-600';
  };

  const getEcoScoreBadge = (score: number) => {
    if (score >= 90) return 'badge-success';
    if (score >= 70) return 'badge-warning';
    return 'badge-error';
  };

  const formatTime = (minutes: number) => {
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    } else {
      const hours = Math.floor(minutes / 60);
      const mins = Math.round(minutes % 60);
      return `${hours}h ${mins > 0 ? mins + 'm' : ''}`;
    }
  };

  const bestOption = comparisons[0];
  const worstOption = comparisons[comparisons.length - 1];

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">
        Transport Mode Comparison
      </h3>
      
      {/* Best and Worst Summary */}
      <div className="summary-cards">
        <div className="summary-card best">
          <div className="summary-header">
            <span className="summary-icon">🥇</span>
            <h4 className="summary-title">Most Eco-Friendly</h4>
          </div>
          <div className="summary-content">
            <div className="mode-info">
              <span className="mode-icon">{getModeIcon(bestOption.mode)}</span>
              <span className="mode-name">{bestOption.name}</span>
            </div>
            <div className="summary-stats">
              <div className="stat">
                <span className="stat-label">CO₂</span>
                <span className="stat-value">{bestOption.totalEmissions.toFixed(1)}g</span>
              </div>
              <div className="stat">
                <span className="stat-label">Score</span>
                <span className="stat-value">{bestOption.ecoScore}/100</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="summary-card worst">
          <div className="summary-header">
            <span className="summary-icon">⚠️</span>
            <h4 className="summary-title">Least Eco-Friendly</h4>
          </div>
          <div className="summary-content">
            <div className="mode-info">
              <span className="mode-icon">{getModeIcon(worstOption.mode)}</span>
              <span className="mode-name">{worstOption.name}</span>
            </div>
            <div className="summary-stats">
              <div className="stat">
                <span className="stat-label">CO₂</span>
                <span className="stat-value">{worstOption.totalEmissions.toFixed(1)}g</span>
              </div>
              <div className="stat">
                <span className="stat-label">Score</span>
                <span className="stat-value">{worstOption.ecoScore}/100</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Comparison */}
      <div className="comparison-list">
        <h4 className="comparison-title">All Options Ranked by Eco-Friendliness</h4>
        
        {comparisons.map((option, index) => (
          <div 
            key={option.mode} 
            className={`comparison-item ${index === 0 ? 'best-option' : ''} ${
              selectedVehicle && option.mode === 'car' ? 'selected-vehicle' : ''
            }`}
          >
            <div className="comparison-header">
              <div className="rank">
                <span className="rank-number">#{index + 1}</span>
                <span className={`badge ${getEcoScoreBadge(option.ecoScore)}`}>
                  {option.ecoScore}/100
                </span>
              </div>
              <div className="mode-header">
                <span className="mode-icon">{getModeIcon(option.mode)}</span>
                <div className="mode-details">
                  <h5 className="mode-name">{option.name}</h5>
                  <p className="mode-description">{option.description}</p>
                </div>
              </div>
            </div>
            
            <div className="comparison-stats">
              <div className="stat-group">
                <div className="stat-item">
                  <span className="stat-icon">💨</span>
                  <div>
                    <span className="stat-label">CO₂ Emissions</span>
                    <span className="stat-value">{option.totalEmissions.toFixed(1)} g</span>
                  </div>
                </div>
                
                <div className="stat-item">
                  <span className="stat-icon">⏱️</span>
                  <div>
                    <span className="stat-label">Travel Time</span>
                    <span className="stat-value">{formatTime(option.timeMinutes)}</span>
                  </div>
                </div>
                
                <div className="stat-item">
                  <span className="stat-icon">💰</span>
                  <div>
                    <span className="stat-label">Estimated Cost</span>
                    <span className="stat-value">${option.cost}</span>
                  </div>
                </div>
                
                {option.savings > 0 && (
                  <div className="stat-item savings">
                    <span className="stat-icon">🌱</span>
                    <div>
                      <span className="stat-label">CO₂ Saved</span>
                      <span className="stat-value text-green-600">
                        +{option.savings.toFixed(1)} g
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {index === 0 && (
              <div className="recommendation">
                <span className="recommendation-icon">✨</span>
                <span className="recommendation-text">
                  Recommended for this distance!
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
      
      {/* Insights */}
      <div className="insights">
        <h4 className="insights-title">💡 Eco Tips</h4>
        <ul className="insights-list">
          <li>Walking and cycling produce zero emissions and improve your health</li>
          <li>Public transport reduces emissions by sharing the load</li>
          <li>Electric vehicles can reduce emissions by up to 70% compared to gasoline cars</li>
          <li>Consider combining transport modes for longer journeys</li>
        </ul>
      </div>
    </div>
  );
};

export default EmissionsComparison;


