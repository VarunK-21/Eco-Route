import React, { useState, useEffect, useRef } from 'react';
import { supabase, SavedVehicle } from '../utils/supabase';

interface VehicleSelectorProps {
  onSelectVehicle: (vehicle: SavedVehicle | null) => void;
  selectedVehicleId?: string;
  vehicleType?: 'car' | 'bike';
}

const VehicleSelector: React.FC<VehicleSelectorProps> = ({ 
  onSelectVehicle, 
  selectedVehicleId,
  vehicleType 
}) => {
  const [vehicles, setVehicles] = useState<SavedVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const getUserId = () => {
    let userId = localStorage.getItem('ecoroute_user_id');
    if (!userId) {
      userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('ecoroute_user_id', userId);
    }
    return userId;
  };

  useEffect(() => {
    fetchVehicles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleType]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      // Don't close if clicking inside the dropdown
      if (dropdownRef.current && dropdownRef.current.contains(target)) {
        return;
      }
      // Close if clicking outside
      setIsOpen(false);
    };

    if (isOpen) {
      // Use mousedown on document to catch clicks outside
      // But delay it slightly to allow dropdown item mousedown to process first
      const timeoutId = setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
      }, 10);

      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen]);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const userId = getUserId();
      
      let query = supabase
        .from('vehicles')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (vehicleType) {
        query = query.eq('vehicle_type', vehicleType);
      }

      const { data, error } = await query;

      if (error) {
        // If table doesn't exist (PGRST205 or 404), just return empty array - table will be created when first vehicle is saved
        if (error.code === 'PGRST205' || error.code === 'PGRST116' || error.message?.includes('404') || error.message?.includes('relation') || error.message?.includes('does not exist') || error.message?.includes('schema cache')) {
          // Table doesn't exist yet - this is expected if user hasn't run the SQL schema
          // Silently return empty array - the table will be created when first vehicle is saved
          setVehicles([]);
          return;
        }
        // For other errors, log but don't break the UI
        console.error('Error fetching vehicles:', error);
        setVehicles([]);
        return;
      }

      if (data) {
        setVehicles(data);
      } else {
        setVehicles([]);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectVehicle = (vehicle: SavedVehicle, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectVehicle(vehicle);
    setIsOpen(false);
  };

  const handleRemoveSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectVehicle(null);
    setIsOpen(false);
  };

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-2">
        <span className="material-symbols-outlined text-xl text-gray-400 animate-spin">sync</span>
      </div>
    );
  }

  const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);

  return (
    <div className="w-full relative" ref={dropdownRef}>
      <div className="w-full flex items-center gap-2">
        <button
          type="button"
          onClick={toggleDropdown}
          className="flex-1 text-left flex items-center justify-between p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg hover:border-primary dark:hover:border-primary transition-colors"
        >
          <div className="flex-1 min-w-0">
            {selectedVehicle ? (
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                  {selectedVehicle.brand} {selectedVehicle.model}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {selectedVehicle.fuel_type} • {selectedVehicle.mileage || 'N/A'} kmpl
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Select a saved vehicle (optional)
              </p>
            )}
          </div>
          <span className={`material-symbols-outlined text-gray-400 transition-transform ml-2 ${isOpen ? 'rotate-180' : ''}`}>
            expand_more
          </span>
        </button>
        {selectedVehicle && (
          <button
            type="button"
            onClick={handleRemoveSelection}
            className="p-3 text-gray-400 hover:text-red-600 transition-colors bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg hover:border-red-300 dark:hover:border-red-700"
            title="Remove selection"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        )}
      </div>

      {isOpen && vehicles.length > 0 && (
        <div 
          className="absolute top-full left-0 right-0 z-50 mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {vehicles.map((vehicle) => (
            <button
              key={vehicle.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelectVehicle(vehicle, e);
              }}
              className={`w-full text-left p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-200 dark:border-gray-700 last:border-b-0 ${
                selectedVehicleId === vehicle.id ? 'bg-primary/10 dark:bg-primary/20' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                    {vehicle.brand} {vehicle.model}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {vehicle.fuel_type} • {vehicle.mileage || 'N/A'} kmpl
                  </p>
                </div>
                {selectedVehicleId === vehicle.id && (
                  <span className="material-symbols-outlined text-primary text-lg ml-2">check</span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {isOpen && vehicles.length === 0 && (
        <div 
          className="absolute top-full left-0 right-0 z-50 mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg shadow-lg p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
            No saved vehicles. Add one from the dashboard!
          </p>
        </div>
      )}
    </div>
  );
};

export default VehicleSelector;
