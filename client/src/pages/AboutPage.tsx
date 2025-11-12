import React from 'react';
import { Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';

const AboutPage: React.FC = () => {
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
            <Link to="/features" className="text-gray-600 dark:text-gray-300 hover:text-primary">Features</Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4 text-center bg-gradient-to-b from-primary/10 to-transparent">
        <div className="container mx-auto max-w-4xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">About Eco-Route</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
            Empowering sustainable travel decisions, one route at a time
          </p>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-4xl">
          <div className="mb-12">
            <h2 className="text-3xl font-bold mb-6 text-center">Our Mission</h2>
            <p className="text-lg text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Eco-Route was created with a simple yet powerful vision: to make eco-friendly travel accessible and easy for everyone. We believe that small choices in our daily commute can lead to significant positive impacts on our environment.
            </p>
            <p className="text-lg text-gray-700 dark:text-gray-300 leading-relaxed">
              By providing accurate, real-time information about the environmental impact of different transportation modes, we empower users to make informed decisions that align with their values and contribute to a more sustainable future.
            </p>
          </div>

          {/* What We Do */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold mb-6 text-center">What We Do</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
                <span className="material-symbols-outlined text-primary text-4xl mb-3">calculate</span>
                <h3 className="text-xl font-bold mb-3">Accurate Calculations</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  We provide precise distance, time, CO2 emissions, and cost estimates for multiple transportation modes based on real-world Indian market data.
                </p>
              </div>
              <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
                <span className="material-symbols-outlined text-primary text-4xl mb-3">route</span>
                <h3 className="text-xl font-bold mb-3">Smart Route Planning</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Compare walking, cycling, public transport, and private vehicles side-by-side to choose the most sustainable option for your journey.
                </p>
              </div>
              <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
                <span className="material-symbols-outlined text-primary text-4xl mb-3">directions_car</span>
                <h3 className="text-xl font-bold mb-3">Vehicle Recognition</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Our intelligent system recognizes 100+ Indian market vehicles and automatically provides accurate mileage and emission data.
                </p>
              </div>
              <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
                <span className="material-symbols-outlined text-primary text-4xl mb-3">savings</span>
                <h3 className="text-xl font-bold mb-3">Cost & Savings</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Track your travel costs in Indian Rupees and see how much you can save by choosing eco-friendly transportation options.
                </p>
              </div>
            </div>
          </div>

          {/* Why It Matters */}
          <div className="mb-12 bg-primary/10 dark:bg-primary/20 p-8 rounded-xl">
            <h2 className="text-3xl font-bold mb-6 text-center">Why It Matters</h2>
            <div className="space-y-4 text-lg text-gray-700 dark:text-gray-300">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary mt-1">check_circle</span>
                <p>
                  <strong>Climate Impact:</strong> Transportation accounts for nearly 25% of global CO2 emissions. Every sustainable choice makes a difference.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary mt-1">check_circle</span>
                <p>
                  <strong>Air Quality:</strong> Reducing vehicle emissions improves air quality in our cities, leading to better health outcomes for everyone.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary mt-1">check_circle</span>
                <p>
                  <strong>Cost Savings:</strong> Eco-friendly transport options like walking, cycling, and public transport can significantly reduce your travel expenses.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary mt-1">check_circle</span>
                <p>
                  <strong>Future Generations:</strong> By making conscious choices today, we create a cleaner, healthier planet for tomorrow.
                </p>
              </div>
            </div>
          </div>

          {/* Our Approach */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold mb-6 text-center">Our Approach</h2>
            <p className="text-lg text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              We believe in transparency and accuracy. All our calculations are based on:
            </p>
            <ul className="space-y-3 text-gray-700 dark:text-gray-300">
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">arrow_forward</span>
                Real-world vehicle specifications from the Indian market
              </li>
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">arrow_forward</span>
                Current fuel prices (Petrol: ₹101/L, Diesel: ₹92/L)
              </li>
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">arrow_forward</span>
                Location-specific public transport pricing
              </li>
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">arrow_forward</span>
                Scientifically validated emission factors
              </li>
            </ul>
          </div>

          {/* Team Values */}
          <div className="text-center">
            <h2 className="text-3xl font-bold mb-6">Our Values</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-6">
                <span className="material-symbols-outlined text-primary text-5xl mb-3">eco</span>
                <h3 className="text-xl font-bold mb-2">Sustainability</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Environmental responsibility at the core of everything we do
                </p>
              </div>
              <div className="p-6">
                <span className="material-symbols-outlined text-primary text-5xl mb-3">verified</span>
                <h3 className="text-xl font-bold mb-2">Accuracy</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Precise, data-driven insights you can trust
                </p>
              </div>
              <div className="p-6">
                <span className="material-symbols-outlined text-primary text-5xl mb-3">groups</span>
                <h3 className="text-xl font-bold mb-2">Accessibility</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Making eco-friendly travel easy for everyone
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 bg-primary/10 dark:bg-primary/20">
        <div className="container mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold mb-4">Join Us in Making a Difference</h2>
          <p className="text-lg text-gray-700 dark:text-gray-300 mb-6">
            Start planning your eco-friendly journey today and be part of the solution.
          </p>
          <Link 
            to="/" 
            className="inline-flex items-center justify-center bg-primary text-background-dark font-bold py-3 px-8 rounded-lg hover:bg-primary/90 transition-colors"
          >
            Start Planning Routes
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

export default AboutPage;






