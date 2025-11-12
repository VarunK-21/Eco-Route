import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { supabase, TravelHistory, SavedVehicle } from '../utils/supabase';

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [travelHistory, setTravelHistory] = useState<TravelHistory[]>([]);
  const [savedVehicles, setSavedVehicles] = useState<SavedVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [showAddVehicleModal, setShowAddVehicleModal] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    brand: '',
    model: '',
    fuel_type: 'petrol',
    mileage: '',
    vehicle_type: 'car' as 'car' | 'bike',
  });
  const [stats, setStats] = useState({
    totalTrips: 0,
    totalDistance: 0,
    totalCarbonSaved: 0,
    totalCost: 0,
    averageCarbonPerTrip: 0,
  });

  // Generate a unique user ID (in a real app, this would come from authentication)
  const getUserId = () => {
    let userId = localStorage.getItem('ecoroute_user_id');
    if (!userId) {
      userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('ecoroute_user_id', userId);
    }
    return userId;
  };

  useEffect(() => {
    fetchTravelHistory();
    fetchSavedVehicles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTravelHistory = async () => {
    try {
      setLoading(true);
      const userId = getUserId();
      
      const { data, error } = await supabase
        .from('travel_history')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching travel history:', error);
        return;
      }

      if (data) {
        setTravelHistory(data);
        calculateStats(data);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedVehicles = async () => {
    try {
      setVehiclesLoading(true);
      const userId = getUserId();
      
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        // If table doesn't exist, just return empty array
        if (error.code === 'PGRST205' || error.code === 'PGRST116' || error.message?.includes('schema cache')) {
          setSavedVehicles([]);
          return;
        }
        console.error('Error fetching vehicles:', error);
        return;
      }

      if (data) {
        setSavedVehicles(data);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setVehiclesLoading(false);
    }
  };

  const deleteVehicle = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this vehicle?')) return;

    try {
      const { error } = await supabase
        .from('vehicles')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting vehicle:', error);
        alert('Failed to delete vehicle. Please try again.');
        return;
      }

      // Refresh the list
      fetchSavedVehicles();
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to delete vehicle. Please try again.');
    }
  };

  const handleAddVehicle = async () => {
    if (!newVehicle.brand || !newVehicle.model) {
      alert('Please enter brand and model');
      return;
    }

    try {
      const userId = getUserId();
      
      const { error } = await supabase
        .from('vehicles')
        .insert({
          user_id: userId,
          brand: newVehicle.brand,
          model: newVehicle.model,
          fuel_type: newVehicle.fuel_type,
          mileage: newVehicle.mileage || null,
          vehicle_type: newVehicle.vehicle_type,
        });

      if (error) {
        console.error('Error adding vehicle:', error);
        alert('Failed to add vehicle. Please try again.');
        return;
      }

      // Reset form and close modal
      setNewVehicle({
        brand: '',
        model: '',
        fuel_type: 'petrol',
        mileage: '',
        vehicle_type: 'car',
      });
      setShowAddVehicleModal(false);
      
      // Refresh the list
      fetchSavedVehicles();
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to add vehicle. Please try again.');
    }
  };

  const calculateStats = (history: TravelHistory[]) => {
    const totalTrips = history.length;
    const totalDistance = history.reduce((sum, trip) => sum + (trip.distance_km || 0), 0);
    const totalCarbon = history.reduce((sum, trip) => sum + (trip.co2_emissions_g || 0), 0);
    const totalCost = history.reduce((sum, trip) => sum + (trip.cost_rupees || 0), 0);
    
    // Calculate carbon saved (assuming average car emits ~120g CO2/km)
    // Carbon saved = (average emissions - actual emissions) * distance
    const averageCarEmissionsPerKm = 120; // grams per km
    const totalCarbonSaved = history.reduce((sum, trip) => {
      const avgEmissions = averageCarEmissionsPerKm * trip.distance_km;
      const actualEmissions = trip.co2_emissions_g || 0;
      return sum + Math.max(0, avgEmissions - actualEmissions);
    }, 0);

    const averageCarbonPerTrip = totalTrips > 0 ? totalCarbon / totalTrips : 0;

    setStats({
      totalTrips,
      totalDistance: Math.round(totalDistance * 10) / 10,
      totalCarbonSaved: Math.round(totalCarbonSaved),
      totalCost: Math.round(totalCost),
      averageCarbonPerTrip: Math.round(averageCarbonPerTrip),
    });
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}hr ${mins}min` : `${hours}hr`;
  };

  const getTransportIcon = (mode: string) => {
    const icons: { [key: string]: string } = {
      walking: 'directions_walk',
      cycling: 'directions_bike',
      car: 'directions_car',
      bike: 'two_wheeler',
      bus: 'directions_bus',
      metro: 'train',
      auto: 'pedal_bike',
    };
    return icons[mode] || 'directions';
  };

  const deleteTrip = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this trip?')) return;

    try {
      const { error } = await supabase
        .from('travel_history')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting trip:', error);
        alert('Failed to delete trip. Please try again.');
        return;
      }

      // Refresh the list
      fetchTravelHistory();
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to delete trip. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white dark:bg-surface-dark shadow-sm border-b border-border-light dark:border-border-dark">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-3xl">compost</span>
            <h1 className="text-2xl font-bold text-primary">Eco-Route</h1>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-gray-600 dark:text-gray-300 hover:text-primary">Home</Link>
            <Link to="/about" className="text-gray-600 dark:text-gray-300 hover:text-primary">About</Link>
            <Link to="/features" className="text-gray-600 dark:text-gray-300 hover:text-primary">Features</Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Page Title */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Travel Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-300">
            Track your eco-friendly journeys and environmental impact
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Trips */}
          <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
            <div className="flex items-center justify-between mb-4">
              <span className="material-symbols-outlined text-primary text-4xl">route</span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                {loading ? '...' : stats.totalTrips}
              </span>
            </div>
            <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Trips</h3>
          </div>

          {/* Total Distance */}
          <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
            <div className="flex items-center justify-between mb-4">
              <span className="material-symbols-outlined text-primary text-4xl">straighten</span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                {loading ? '...' : `${stats.totalDistance} km`}
              </span>
            </div>
            <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Distance Traveled</h3>
          </div>

          {/* Carbon Saved */}
          <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
            <div className="flex items-center justify-between mb-4">
              <span className="material-symbols-outlined text-primary text-4xl">eco</span>
              <span className="text-2xl font-bold text-green-600 dark:text-green-400">
                {loading ? '...' : `${(stats.totalCarbonSaved / 1000).toFixed(1)} kg`}
              </span>
            </div>
            <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">CO₂ Saved</h3>
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              vs average car emissions
            </p>
          </div>

          {/* Total Cost */}
          <div className="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-md border border-border-light dark:border-border-dark">
            <div className="flex items-center justify-between mb-4">
              <span className="material-symbols-outlined text-primary text-4xl">currency_rupee</span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                {loading ? '...' : `₹${stats.totalCost}`}
              </span>
            </div>
            <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Cost</h3>
          </div>
        </div>

        {/* Additional Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-gradient-to-br from-primary/20 to-primary/5 dark:from-primary/30 dark:to-primary/10 p-6 rounded-xl border border-primary/30">
            <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
              Average Carbon per Trip
            </h3>
            <p className="text-3xl font-bold text-primary">
              {loading ? '...' : `${(stats.averageCarbonPerTrip / 1000).toFixed(2)} kg`}
            </p>
          </div>
          <div className="bg-gradient-to-br from-green-500/20 to-green-500/5 dark:from-green-500/30 dark:to-green-500/10 p-6 rounded-xl border border-green-500/30">
            <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
              Environmental Impact
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              You've saved approximately{' '}
              <span className="font-bold text-green-600 dark:text-green-400">
                {loading ? '...' : `${(stats.totalCarbonSaved / 1000).toFixed(1)} kg`}
              </span>{' '}
              of CO₂ by choosing eco-friendly transport options!
            </p>
          </div>
        </div>

        {/* Travel History */}
        <div className="bg-white dark:bg-surface-dark rounded-xl shadow-md border border-border-light dark:border-border-dark">
          <div className="p-6 border-b border-border-light dark:border-border-dark">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Travel History</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Your past eco-friendly journeys
            </p>
          </div>

          {loading ? (
            <div className="p-8 text-center">
              <span className="material-symbols-outlined text-4xl text-gray-400 animate-spin">sync</span>
              <p className="mt-4 text-gray-600 dark:text-gray-400">Loading travel history...</p>
            </div>
          ) : travelHistory.length === 0 ? (
            <div className="p-8 text-center">
              <span className="material-symbols-outlined text-6xl text-gray-400 mb-4">route</span>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                No travel history yet. Start planning your first eco-friendly route!
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 bg-primary text-background-dark font-bold py-2 px-6 rounded-lg hover:bg-primary/90 transition-colors"
              >
                <span className="material-symbols-outlined">add</span>
                Plan a Route
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border-light dark:divide-border-dark">
              {travelHistory.map((trip) => (
                <div
                  key={trip.id}
                  className="p-6 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors cursor-pointer"
                  onClick={() => {
                    // Navigate to route details page with trip data
                    const params = new URLSearchParams({
                      from: trip.from_location,
                      to: trip.to_location,
                      transportMode: trip.transport_mode,
                    });
                    
                    if (trip.from_lat && trip.from_lng) {
                      params.append('fromLat', trip.from_lat.toString());
                      params.append('fromLng', trip.from_lng.toString());
                    }
                    if (trip.to_lat && trip.to_lng) {
                      params.append('toLat', trip.to_lat.toString());
                      params.append('toLng', trip.to_lng.toString());
                    }
                    
                    // Store vehicle data if available
                    if (trip.vehicle_info) {
                      sessionStorage.setItem('routeVehicleData', JSON.stringify({
                        transportMode: trip.transport_mode,
                        vehicleData: {
                          vehicleInputs: {
                            model: trip.vehicle_info.model || '',
                            company: trip.vehicle_info.brand || '',
                            mileage: trip.vehicle_info.mileage || '',
                            fuelType: trip.vehicle_info.fuelType || ''
                          }
                        }
                      }));
                      
                      // Store vehicle specs for display
                      const specsData: any = {
                        brand: trip.vehicle_info.brand,
                        model: trip.vehicle_info.model,
                        fuelType: trip.vehicle_info.fuelType,
                        mileage: trip.vehicle_info.mileage
                      };
                      
                      sessionStorage.setItem('routeVehicleSpecs', JSON.stringify({
                        transportMode: trip.transport_mode,
                        specs: specsData
                      }));
                    }
                    
                    navigate(`/route-details?${params.toString()}`);
                  }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="material-symbols-outlined text-primary text-2xl">
                          {getTransportIcon(trip.transport_mode)}
                        </span>
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white capitalize">
                            {trip.transport_mode}
                          </h3>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {formatDate(trip.created_at)}
                          </p>
                        </div>
                      </div>

                      <div className="ml-11 space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="material-symbols-outlined text-green-600 text-lg">location_on</span>
                          <span className="text-gray-700 dark:text-gray-300">{trip.from_location}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="material-symbols-outlined text-red-600 text-lg">location_on</span>
                          <span className="text-gray-700 dark:text-gray-300">{trip.to_location}</span>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                          <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Distance</p>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {trip.distance_km.toFixed(1)} km
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Duration</p>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {formatDuration(trip.duration_minutes)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">CO₂ Emissions</p>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {trip.co2_emissions_g > 0 
                                ? `${(trip.co2_emissions_g / 1000).toFixed(2)} kg`
                                : trip.transport_mode === 'walking' || trip.transport_mode === 'cycling'
                                  ? '0.00 kg'
                                  : 'N/A'}
                            </p>
                          </div>
                          {trip.cost_rupees && (
                            <div>
                              <p className="text-xs text-gray-500 dark:text-gray-400">Cost</p>
                              <p className="font-semibold text-gray-900 dark:text-white">
                                ₹{trip.cost_rupees.toFixed(0)}
                              </p>
                            </div>
                          )}
                        </div>

                        {trip.vehicle_info && (
                          <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Vehicle</p>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {trip.vehicle_info.brand} {trip.vehicle_info.model}
                              {trip.vehicle_info.fuelType && (
                                <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                                  ({trip.vehicle_info.fuelType})
                                </span>
                              )}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (trip.id) deleteTrip(trip.id);
                      }}
                      className="ml-4 p-2 text-gray-400 hover:text-red-600 transition-colors"
                      title="Delete trip"
                    >
                      <span className="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Vehicles */}
        <div className="bg-white dark:bg-surface-dark rounded-xl shadow-md border border-border-light dark:border-border-dark mt-8">
          <div className="p-6 border-b border-border-light dark:border-border-dark flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Saved Vehicles</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Your saved vehicles for quick route planning
              </p>
            </div>
            <button
              onClick={() => setShowAddVehicleModal(true)}
              className="flex items-center gap-2 bg-primary text-background-dark font-bold py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
            >
              <span className="material-symbols-outlined text-lg">add</span>
              Add Vehicle
            </button>
          </div>

          {vehiclesLoading ? (
            <div className="p-8 text-center">
              <span className="material-symbols-outlined text-4xl text-gray-400 animate-spin">sync</span>
              <p className="mt-4 text-gray-600 dark:text-gray-400">Loading vehicles...</p>
            </div>
          ) : savedVehicles.length === 0 ? (
            <div className="p-8 text-center">
              <span className="material-symbols-outlined text-6xl text-gray-400 mb-4">directions_car</span>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                No saved vehicles yet. Vehicles will be automatically saved when you recognize them during route planning.
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 bg-primary text-background-dark font-bold py-2 px-6 rounded-lg hover:bg-primary/90 transition-colors"
              >
                <span className="material-symbols-outlined">add</span>
                Plan a Route
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
              {savedVehicles.map((vehicle) => (
                <div
                  key={vehicle.id}
                  className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-5 border border-gray-200 dark:border-gray-700 hover:border-primary dark:hover:border-primary transition-colors"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary text-3xl">
                        {vehicle.vehicle_type === 'car' ? 'directions_car' : 'two_wheeler'}
                      </span>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white text-lg">
                          {vehicle.brand} {vehicle.model}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                          {vehicle.vehicle_type} • {vehicle.fuel_type}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => vehicle.id && deleteVehicle(vehicle.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                      title="Delete vehicle"
                    >
                      <span className="material-symbols-outlined text-lg">delete</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {vehicle.mileage && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Mileage</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {vehicle.mileage} kmpl
                        </span>
                      </div>
                    )}

                    {vehicle.specs && (
                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Specifications</p>
                        <div className="space-y-1.5 text-xs">
                          {vehicle.specs.engine && (
                            <div className="flex justify-between">
                              <span className="text-gray-600 dark:text-gray-400">Engine</span>
                              <span className="text-gray-900 dark:text-white font-medium">{vehicle.specs.engine}</span>
                            </div>
                          )}
                          {vehicle.specs.power && (
                            <div className="flex justify-between">
                              <span className="text-gray-600 dark:text-gray-400">Power</span>
                              <span className="text-gray-900 dark:text-white font-medium">{vehicle.specs.power}</span>
                            </div>
                          )}
                          {vehicle.specs.torque && (
                            <div className="flex justify-between">
                              <span className="text-gray-600 dark:text-gray-400">Torque</span>
                              <span className="text-gray-900 dark:text-white font-medium">{vehicle.specs.torque}</span>
                            </div>
                          )}
                          {vehicle.specs.transmission && (
                            <div className="flex justify-between">
                              <span className="text-gray-600 dark:text-gray-400">Transmission</span>
                              <span className="text-gray-900 dark:text-white font-medium">{vehicle.specs.transmission}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {vehicle.created_at && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                        Added {formatDate(vehicle.created_at)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Vehicle Modal */}
        {showAddVehicleModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-surface-dark rounded-xl shadow-xl max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Add Vehicle</h3>
                <button
                  onClick={() => setShowAddVehicleModal(false)}
                  className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Vehicle Type *
                  </label>
                  <select
                    value={newVehicle.vehicle_type}
                    onChange={(e) => setNewVehicle({ ...newVehicle, vehicle_type: e.target.value as 'car' | 'bike' })}
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="car">Car</option>
                    <option value="bike">Bike</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Brand *
                  </label>
                  <input
                    type="text"
                    value={newVehicle.brand}
                    onChange={(e) => setNewVehicle({ ...newVehicle, brand: e.target.value })}
                    placeholder="e.g., Honda, Toyota"
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Model *
                  </label>
                  <input
                    type="text"
                    value={newVehicle.model}
                    onChange={(e) => setNewVehicle({ ...newVehicle, model: e.target.value })}
                    placeholder="e.g., Civic, CB350"
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Fuel Type *
                  </label>
                  <select
                    value={newVehicle.fuel_type}
                    onChange={(e) => setNewVehicle({ ...newVehicle, fuel_type: e.target.value })}
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="petrol">Petrol</option>
                    <option value="diesel">Diesel</option>
                    <option value="electric">Electric</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Mileage (kmpl) <span className="text-gray-500 text-xs">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={newVehicle.mileage}
                    onChange={(e) => setNewVehicle({ ...newVehicle, mileage: e.target.value })}
                    placeholder="e.g., 25"
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setShowAddVehicleModal(false)}
                    className="flex-1 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-medium py-2 px-4 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddVehicle}
                    className="flex-1 bg-primary text-background-dark font-bold py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    Add Vehicle
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
