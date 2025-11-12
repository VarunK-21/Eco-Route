import React from 'react';
import { Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';

const FeaturesPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white dark:bg-surface-dark shadow-sm border-b border-border-light dark:border-border-dark">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-3xl">eco</span>
            <h1 className="text-2xl font-bold text-primary">Eco-Route</h1>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-gray-600 dark:text-gray-300 hover:text-primary">Home</Link>
            <Link to="/about" className="text-gray-600 dark:text-gray-300 hover:text-primary">About</Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4 text-center bg-gradient-to-b from-primary/10 to-transparent">
        <div className="container mx-auto max-w-4xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Powerful Features</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
            Everything you need to plan sustainable, cost-effective journeys
          </p>
        </div>
      </section>

      {/* Main Features */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          
          {/* Feature 1: Multi-Modal Transportation */}
          <div className="mb-16 grid md:grid-cols-2 gap-8 items-center">
            <div>
              <span className="material-symbols-outlined text-primary text-6xl mb-4 block">directions</span>
              <h2 className="text-3xl font-bold mb-4">Multi-Modal Transportation</h2>
              <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">
                Compare 7 different transport modes side-by-side to find the perfect option for your journey.
              </p>
              <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Walking - 0g CO2, completely free
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Cycling - Eco-friendly and healthy
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Public Transport - Bus & Metro with location-based pricing
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Auto-rickshaw - Convenient local transport
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Car & Bike - Vehicle-specific calculations
                </li>
              </ul>
            </div>
            <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-lg border border-border-light dark:border-border-dark">
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">directions_walk</span>
                    <span className="font-semibold">Walking</span>
                  </div>
                  <span className="text-green-600 font-bold">0g CO2</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">directions_bike</span>
                    <span className="font-semibold">Cycling</span>
                  </div>
                  <span className="text-green-600 font-bold">0g CO2</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">directions_bus</span>
                    <span className="font-semibold">Bus</span>
                  </div>
                  <span className="text-blue-600 font-bold">₹2-3/km</span>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 2: Smart Vehicle Recognition */}
          <div className="mb-16 grid md:grid-cols-2 gap-8 items-center">
            <div className="order-2 md:order-1 bg-white dark:bg-surface-dark p-6 rounded-xl shadow-lg border border-border-light dark:border-border-dark">
              <div className="space-y-4">
                <div className="p-4 bg-primary/10 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">Type your vehicle:</p>
                  <div className="bg-white dark:bg-gray-900 p-3 rounded border border-gray-300 dark:border-gray-600">
                    <p className="font-mono">Honda City 2020</p>
                  </div>
                </div>
                <div className="flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-3xl">arrow_downward</span>
                </div>
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                  <p className="text-sm font-semibold mb-2 text-green-800 dark:text-green-300">✓ Vehicle Recognized!</p>
                  <div className="space-y-1 text-sm">
                    <p><strong>Brand:</strong> Honda</p>
                    <p><strong>Model:</strong> City</p>
                    <p><strong>Year:</strong> 2020</p>
                    <p><strong>Mileage:</strong> 17.8 km/l</p>
                    <p><strong>Engine:</strong> 1500cc</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="order-1 md:order-2">
              <span className="material-symbols-outlined text-primary text-6xl mb-4 block">auto_awesome</span>
              <h2 className="text-3xl font-bold mb-4">Intelligent Vehicle Recognition</h2>
              <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">
                Simply type your vehicle name and let our AI do the rest. No manual data entry needed!
              </p>
              <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  100+ vehicles in our database
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  15+ car brands including Maruti, Honda, Hyundai, Tata
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  8+ two-wheeler brands including Hero, Bajaj, TVS, Royal Enfield
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Automatic mileage, engine size, and fuel type detection
                </li>
              </ul>
            </div>
          </div>

          {/* Feature 3: Accurate Calculations */}
          <div className="mb-16 grid md:grid-cols-2 gap-8 items-center">
            <div>
              <span className="material-symbols-outlined text-primary text-6xl mb-4 block">calculate</span>
              <h2 className="text-3xl font-bold mb-4">Accurate Calculations</h2>
              <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">
                Get precise estimates based on real-world Indian market data and current prices.
              </p>
              <div className="space-y-3">
                <div className="p-4 bg-white dark:bg-surface-dark rounded-lg border border-border-light dark:border-border-dark">
                  <h4 className="font-bold mb-2">Distance & Time</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Accurate distances for major Indian cities with smart time formatting (1hr 20min instead of "80 min")
                  </p>
                </div>
                <div className="p-4 bg-white dark:bg-surface-dark rounded-lg border border-border-light dark:border-border-dark">
                  <h4 className="font-bold mb-2">CO2 Emissions</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Vehicle-specific calculations based on fuel type, engine size, and mileage
                  </p>
                </div>
                <div className="p-4 bg-white dark:bg-surface-dark rounded-lg border border-border-light dark:border-border-dark">
                  <h4 className="font-bold mb-2">Cost Estimates</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Current fuel prices (Petrol ₹101/L, Diesel ₹92/L) with location-dependent public transport rates
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-br from-primary/20 to-primary/5 p-8 rounded-xl">
              <div className="space-y-6">
                <div className="bg-white dark:bg-surface-dark p-4 rounded-lg shadow-md">
                  <p className="text-sm text-gray-500 mb-1">Distance</p>
                  <p className="text-2xl font-bold text-primary">41.5 km</p>
                </div>
                <div className="bg-white dark:bg-surface-dark p-4 rounded-lg shadow-md">
                  <p className="text-sm text-gray-500 mb-1">Duration</p>
                  <p className="text-2xl font-bold text-primary">1hr 20min</p>
                </div>
                <div className="bg-white dark:bg-surface-dark p-4 rounded-lg shadow-md">
                  <p className="text-sm text-gray-500 mb-1">CO2 Emissions</p>
                  <p className="text-2xl font-bold text-green-600">0g</p>
                  <p className="text-xs text-gray-500 mt-1">Walking/Cycling</p>
                </div>
                <div className="bg-white dark:bg-surface-dark p-4 rounded-lg shadow-md">
                  <p className="text-sm text-gray-500 mb-1">Cost</p>
                  <p className="text-2xl font-bold text-blue-600">₹124</p>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 4: Interactive Maps */}
          <div className="mb-16 grid md:grid-cols-2 gap-8 items-center">
            <div className="order-2 md:order-1">
              <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-lg border border-border-light dark:border-border-dark">
                <div className="aspect-video bg-gradient-to-br from-green-100 to-blue-100 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg flex items-center justify-center mb-4">
                  <div className="text-center">
                    <span className="material-symbols-outlined text-primary text-6xl mb-2">map</span>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Interactive Route Visualization</p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 p-2 bg-primary/10 rounded">
                    <span className="material-symbols-outlined text-green-600 text-lg">location_on</span>
                    <span>Start: Chengalpattu</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-primary/10 rounded">
                    <span className="material-symbols-outlined text-red-600 text-lg">location_on</span>
                    <span>End: Anna University</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="order-1 md:order-2">
              <span className="material-symbols-outlined text-primary text-6xl mb-4 block">map</span>
              <h2 className="text-3xl font-bold mb-4">Interactive Maps</h2>
              <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">
                Visualize your route with detailed maps powered by Google Maps.
              </p>
              <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Real-time route visualization
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Start and end markers
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Turn-by-turn directions
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Zoom and pan controls
                </li>
              </ul>
            </div>
          </div>

          {/* Feature 5: Dark Mode */}
          <div className="mb-16 grid md:grid-cols-2 gap-8 items-center">
            <div>
              <span className="material-symbols-outlined text-primary text-6xl mb-4 block">dark_mode</span>
              <h2 className="text-3xl font-bold mb-4">Beautiful Dark Mode</h2>
              <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">
                Switch between light and dark themes with our elegant eco-inspired design.
              </p>
              <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Black and green theme for dark mode
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Persistent preference (remembers your choice)
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  System theme detection
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
                  Smooth transitions and custom scrollbars
                </li>
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-6 rounded-xl shadow-lg border-2 border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-bold">Light Mode</span>
                  <span className="material-symbols-outlined text-yellow-500">light_mode</span>
                </div>
                <div className="space-y-2">
                  <div className="h-2 bg-gray-200 rounded"></div>
                  <div className="h-2 bg-primary rounded w-3/4"></div>
                  <div className="h-2 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
              <div className="bg-black p-6 rounded-xl shadow-lg border-2 border-primary">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-bold text-white">Dark Mode</span>
                  <span className="material-symbols-outlined text-primary">dark_mode</span>
                </div>
                <div className="space-y-2">
                  <div className="h-2 bg-gray-800 rounded"></div>
                  <div className="h-2 bg-primary rounded w-3/4"></div>
                  <div className="h-2 bg-gray-800 rounded w-1/2"></div>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 6: Smart Location Detection */}
          <div className="mb-16">
            <div className="text-center mb-8">
              <span className="material-symbols-outlined text-primary text-6xl mb-4 block">my_location</span>
              <h2 className="text-3xl font-bold mb-4">Precise Location Detection</h2>
              <p className="text-lg text-gray-700 dark:text-gray-300 max-w-2xl mx-auto">
                High-precision GPS detection with building-level accuracy including restaurants, landmarks, and specific addresses.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
                <span className="material-symbols-outlined text-primary text-4xl mb-3">gps_fixed</span>
                <h3 className="text-xl font-bold mb-2">Auto-Detect</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  One-click location detection with high accuracy GPS positioning
                </p>
              </div>
              <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
                <span className="material-symbols-outlined text-primary text-4xl mb-3">search</span>
                <h3 className="text-xl font-bold mb-2">Smart Search</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Search for any place with real-time suggestions and building names
                </p>
              </div>
              <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
                <span className="material-symbols-outlined text-primary text-4xl mb-3">place</span>
                <h3 className="text-xl font-bold mb-2">Landmarks</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Recognizes restaurants, malls, parks, and popular destinations
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 bg-primary/10 dark:bg-primary/20">
        <div className="container mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Experience These Features?</h2>
          <p className="text-lg text-gray-700 dark:text-gray-300 mb-6">
            Start planning your eco-friendly routes today and discover all that Eco-Route has to offer.
          </p>
          <Link 
            to="/" 
            className="inline-flex items-center justify-center bg-primary text-background-dark font-bold py-3 px-8 rounded-lg hover:bg-primary/90 transition-colors"
          >
            Get Started Now
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-surface-light dark:bg-surface-dark py-8 px-4 border-t border-border-light dark:border-border-dark">
        <div className="container mx-auto text-center">
          <p className="text-gray-500 dark:text-gray-400">
            © 2024 Eco-Route. All rights reserved.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            🌱 Plan Smart. Travel Green. Save the Planet. 🌱
          </p>
        </div>
      </footer>
    </div>
  );
};

export default FeaturesPage;

