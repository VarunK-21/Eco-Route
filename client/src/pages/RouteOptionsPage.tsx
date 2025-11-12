import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { supabase, SavedVehicle } from '../utils/supabase';
import { api } from '../utils/api';

interface RouteOption {
  id: string;
  mode: string;
  icon: string;
  time: string;
  distance: string;
  co2: string;
  cost: string;
  isBest?: boolean;
  requiresVehicleDetails?: boolean;
  vehicleInputs?: {
    model: string;
    company: string;
    mileage: string;
    fuelType?: string;
  };
  recognizedSpecs?: {
    engine: string;
    power: string;
    torque: string;
    transmission: string;
    mileage: string;
    fuelType: string;
    year: number;
    category: string;
    emissionStandard?: string;
    bore?: string;
    source?: string;
  };
  recognitionResult?: {
    status: 'loading' | 'success' | 'error';
    message: string;
    suggestion?: any;
  } | null;
}

// Helper function to format location names for display
const formatLocationName = (location: string): string => {
  if (!location) return '';
  
  // Remove "India" from the end if present (redundant)
  let cleaned = location.replace(/,\s*India\s*$/i, '').trim();
  
  // Split by comma
  const parts = cleaned.split(',').map(p => p.trim()).filter(p => p.length > 0);
  
  if (parts.length === 0) return location;
  
  // If we have multiple parts, extract key information
  if (parts.length > 2) {
    // First part is usually the building/place name
    const firstPart = parts[0];
    
    // Find the state part (usually contains "Tamil Nadu", "Maharashtra", etc.)
    const statePart = parts.find(p => 
      /(Tamil Nadu|Maharashtra|Karnataka|Delhi|West Bengal|Gujarat|Rajasthan|Punjab|Haryana|Uttar Pradesh|Bihar|Odisha|Assam|Madhya Pradesh|Andhra Pradesh|Telangana|Kerala|Jharkhand|Chhattisgarh|Himachal Pradesh|Uttarakhand|Goa|Manipur|Meghalaya|Mizoram|Nagaland|Tripura|Arunachal Pradesh|Sikkim)/i.test(p)
    );
    
    // Find city/area (usually the part before state, or a recognizable city name)
    const cityPart = parts.find((p, idx) => {
      if (statePart && parts.indexOf(statePart) > 0 && idx === parts.indexOf(statePart) - 1) {
        return true;
      }
      // Check for common city indicators
      return /(Nagar|City|Pur|Nagar|Colony|Area|Road|Street)/i.test(p) && idx > 0;
    });
    
    // Build the formatted string
    const resultParts: string[] = [];
    
    // Add building/place name (first part)
    if (firstPart) {
      // Truncate if too long
      const displayFirst = firstPart.length > 35 ? firstPart.substring(0, 32) + '...' : firstPart;
      resultParts.push(displayFirst);
    }
    
    // Add city/area if found
    if (cityPart && cityPart !== firstPart) {
      resultParts.push(cityPart);
    }
    
    // Add state if found
    if (statePart) {
      resultParts.push(statePart);
    }
    
    // If we have a result, return it
    if (resultParts.length > 0) {
      return resultParts.join(', ');
    }
  }
  
  // Fallback: for shorter addresses or if parsing failed, return cleaned version
  // But limit total length
  if (cleaned.length > 70) {
    return cleaned.substring(0, 67) + '...';
  }
  
  return cleaned;
};

const RouteOptionsPage: React.FC = () => {
  const location = useLocation();
  const [routeOptions, setRouteOptions] = useState<RouteOption[]>([]);
  const [sortBy, setSortBy] = useState('Eco Transport');
  const [fromLocation, setFromLocation] = useState('');
  const [toLocation, setToLocation] = useState('');
  const [loading, setLoading] = useState(false);

  // Get user ID helper
  const getUserId = () => {
    let userId = localStorage.getItem('ecoroute_user_id');
    if (!userId) {
      userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('ecoroute_user_id', userId);
    }
    return userId;
  };

  // Save vehicle to database
  const saveVehicleToDatabase = async (vehicleData: {
    brand: string;
    model: string;
    fuel_type: string;
    mileage?: string;
    vehicle_type: 'car' | 'bike';
    specs?: any;
  }) => {
    try {
      const userId = getUserId();
      
      // Check if vehicle already exists
      const { data: existing, error: checkError } = await supabase
        .from('vehicles')
        .select('id')
        .eq('user_id', userId)
        .eq('brand', vehicleData.brand)
        .eq('model', vehicleData.model)
        .eq('fuel_type', vehicleData.fuel_type)
        .eq('vehicle_type', vehicleData.vehicle_type)
        .maybeSingle();

      // If table doesn't exist, skip saving (user needs to create table first)
      if (checkError && (checkError.code === 'PGRST205' || checkError.code === 'PGRST116' || checkError.message?.includes('schema cache'))) {
        console.warn('[RouteOptions] Vehicles table does not exist. Please run the SQL schema in Supabase to create it.');
        return;
      }

      if (existing) {
        // Update existing vehicle
        const { error: updateError } = await supabase
          .from('vehicles')
          .update({
            mileage: vehicleData.mileage,
            specs: vehicleData.specs,
            updated_at: new Date().toISOString()
          })
          .eq('id', existing.id);
        
        if (updateError) {
          console.warn('[RouteOptions] Failed to update vehicle:', updateError);
        }
      } else {
        // Insert new vehicle
        const { error: insertError } = await supabase
          .from('vehicles')
          .insert({
            user_id: userId,
            brand: vehicleData.brand,
            model: vehicleData.model,
            fuel_type: vehicleData.fuel_type,
            mileage: vehicleData.mileage,
            vehicle_type: vehicleData.vehicle_type,
            specs: vehicleData.specs
          });
        
        if (insertError) {
          console.warn('[RouteOptions] Failed to insert vehicle:', insertError);
        } else {
          console.log('[RouteOptions] Vehicle saved successfully:', vehicleData.brand, vehicleData.model);
        }
      }
    } catch (error) {
      console.warn('[RouteOptions] Failed to save vehicle to database:', error);
      // Don't show error to user, just log it
    }
  };

  // Get route options from backend API
  useEffect(() => {
    // Get locations from navigation state
    if (location.state) {
      setFromLocation(location.state.from || '');
      setToLocation(location.state.to || '');
      // Store coords if provided
      // @ts-ignore
      if (location.state.fromLat && location.state.fromLng) {
        // @ts-ignore
        (window as any).__fromCoords = { lat: location.state.fromLat, lng: location.state.fromLng };
      }
      // @ts-ignore
      if (location.state.toLat && location.state.toLng) {
        // @ts-ignore
        (window as any).__toCoords = { lat: location.state.toLat, lng: location.state.toLng };
      }
    }

    const fetchRouteOptions = async () => {
      if (fromLocation && toLocation) {
        setLoading(true);
        try {
          const response = await fetch(api.routesOptions(), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: fromLocation,
              to: toLocation,
              // Include coords if available for backend to use precise distance
              fromCoords: (window as any).__fromCoords,
              toCoords: (window as any).__toCoords
            })
          });

          const data = await response.json();
          if (data.success && data.options) {
            // Map the API response to our RouteOption interface
            const mappedOptions = data.options.map((opt: any) => ({
              id: opt.id,
              mode: opt.name,
              icon: opt.icon,
              time: opt.time,
              distance: opt.distance,
              co2: opt.co2,
              cost: opt.cost,
              requiresVehicleDetails: opt.requiresVehicleDetails || false,
              // Add vehicle inputs for car and bike
              vehicleInputs: (opt.id === 'car' || opt.id === 'bike') ? {
                model: '',
                company: '',
                mileage: '',
                fuelType: ''
              } : undefined
            }));
            setRouteOptions(mappedOptions);
          }
        } catch (error) {
          console.error('Error fetching route options:', error);
          // Fallback to mock data
          setRouteOptions([
            {
              id: 'walking',
              mode: 'Walking',
              icon: 'directions_walk',
              time: '8hr',
              distance: '42 km',
              co2: '0g',
              cost: '₹0',
              isBest: true
            },
            {
              id: 'cycling',
              mode: 'Bicycle',
              icon: 'directions_bike',
              time: '3hr',
              distance: '42 km',
              co2: '0g',
              cost: '₹0'
            },
            {
              id: 'bike',
              mode: 'Bike',
              icon: 'two_wheeler',
              time: '1hr 15min',
              distance: '42 km',
              co2: 'Enter vehicle details',
              cost: 'Enter vehicle details',
              requiresVehicleDetails: true,
              vehicleInputs: {
                model: '',
                company: '',
                mileage: '',
                fuelType: ''
              }
            },
            {
              id: 'car',
              mode: 'Car',
              icon: 'directions_car',
              time: '1hr 5min',
              distance: '42 km',
              co2: 'Enter vehicle details',
              cost: 'Enter vehicle details',
              requiresVehicleDetails: true,
              vehicleInputs: {
                model: '',
                company: '',
                mileage: '',
                fuelType: ''
              }
            },
            {
              id: 'bus',
              mode: 'Bus',
              icon: 'directions_bus',
              time: '1hr 30min',
              distance: '42 km',
              co2: '2100g',
              cost: '₹126'
            },
            {
              id: 'metro',
              mode: 'Metro',
              icon: 'train',
              time: '1hr 20min',
              distance: '42 km',
              co2: '1470g',
              cost: '₹78'
            }
          ]);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchRouteOptions();
  }, [fromLocation, toLocation, location.state]);

  const handleVehicleInputChange = (optionId: string, field: string, value: string) => {
    setRouteOptions(prev => prev.map(option => 
      option.id === optionId && option.vehicleInputs
        ? {
            ...option,
            vehicleInputs: {
              ...option.vehicleInputs,
              [field]: value
            }
          }
        : option
    ));
  };

  const handleVehicleRecognition = async (optionId: string) => {
    const option = routeOptions.find(opt => opt.id === optionId);
    if (!option?.vehicleInputs) return;

    // Set loading state for the specific option
    setRouteOptions(prev => prev.map(opt => 
      opt.id === optionId ? { ...opt, recognitionResult: { status: 'loading', message: 'Recognizing...' } } : opt
    ));

    const { model, company, mileage, fuelType } = option.vehicleInputs;
    // Merge fuel type directly into model string per user's requested logic
    const vehicleInput = `${company} ${model} ${fuelType || ''}`.trim();

    if (!company || !model) {
      setRouteOptions(prev => prev.map(opt => 
        opt.id === optionId ? { ...opt, recognitionResult: { status: 'error', message: '⚠️ Please enter both Company and Model to recognize the vehicle.' } } : opt
      ));
      return;
    }

    try {
      const response = await fetch(api.vehicleRecognize(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ vehicleInput, fuelType, mileageHint: mileage })
      });

      const data = await response.json();
      
      if (data.success && data.vehicle && data.specs) {
        // Update the vehicle inputs and specs with recognized details
        const updatedVehicleInputs = {
          model: data.vehicle.model,
          company: data.vehicle.brand,
          mileage: data.vehicle.mileage?.toString() || option.vehicleInputs?.mileage || '',
          fuelType: data.specs.fuelType || option.vehicleInputs?.fuelType || ''
        };

        setRouteOptions(prev => prev.map(opt => {
          if (opt.id === optionId) {
            return {
              ...opt,
              vehicleInputs: {
                ...opt.vehicleInputs,
                ...updatedVehicleInputs
              },
              recognizedSpecs: data.specs,
              // Remove any Gemini source suffix like "(Gemini AI (...))"
              recognitionResult: { status: 'success', message: (data.message || '').replace(/\s*\(Gemini AI[\s\S]*$/, '') }
            };
          }
          return opt;
        }));

        // Store vehicle specs in sessionStorage for route details page
        try {
          sessionStorage.setItem('routeVehicleSpecs', JSON.stringify({
            transportMode: optionId,
            specs: data.specs
          }));
        } catch (e) {
          console.warn('[RouteOptions] Failed to store vehicle specs:', e);
        }

        // Auto-save vehicle to database
        await saveVehicleToDatabase({
          brand: data.vehicle.brand,
          model: data.vehicle.model,
          fuel_type: data.specs.fuelType || updatedVehicleInputs.fuelType || 'petrol',
          mileage: data.vehicle.mileage?.toString() || updatedVehicleInputs.mileage || '',
          vehicle_type: optionId === 'car' ? 'car' : 'bike',
          specs: data.specs
        });

        // Automatically recalculate emissions and cost after successful recognition
        await recalculateRouteWithVehicle(optionId, updatedVehicleInputs);
      } else {
        // Show error message and suggestion if available
        setRouteOptions(prev => prev.map(opt => 
          opt.id === optionId ? { 
            ...opt, 
            recognizedSpecs: undefined, // Clear previous specs
            recognitionResult: { 
              status: 'error', 
              message: data.message || 'Vehicle not found in online databases.',
              suggestion: data.suggestion
            } 
          } : opt
        ));
      }
    } catch (error) {
      console.error('Error recognizing vehicle:', error);
      setRouteOptions(prev => prev.map(opt => 
        opt.id === optionId ? { 
          ...opt, 
          recognizedSpecs: undefined,
          recognitionResult: { 
            status: 'error', 
            message: '❌ Error connecting to vehicle database. Please check your internet connection and try again.'
          } 
        } : opt
      ));
    }
  };

  // Helper function to recalculate a single route with vehicle data
  const recalculateRouteWithVehicle = async (optionId: string, vehicleInputs: any) => {
    try {
      // Build vehicleInfo object with just this vehicle
      const vehicleInfo: Record<string, any> = {
        [optionId]: vehicleInputs
      };

      const response = await fetch(api.routesOptions(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromLocation,
          to: toLocation,
          vehicleInfo,
          fromCoords: (window as any).__fromCoords,
          toCoords: (window as any).__toCoords
        })
      });

      const data = await response.json();
      if (data.success && data.options) {
        // Update only the specific route option with new CO2 and cost
        setRouteOptions(prev => prev.map(opt => {
          if (opt.id === optionId) {
            const fresh = data.options.find((o: any) => o.id === optionId);
            if (fresh) {
              return {
                ...opt,
                time: fresh.time,
                distance: fresh.distance,
                co2: fresh.co2,
                cost: fresh.cost,
                requiresVehicleDetails: fresh.requiresVehicleDetails
              };
            }
          }
          return opt;
        }));
      }
    } catch (error) {
      console.error('Error recalculating route with vehicle:', error);
    }
  };

  const handleCalculate = async () => {
    // Recalculate routes with updated vehicle data
    setLoading(true);
    try {
      // Build vehicleInfo object keyed by mode id expected by backend
      const vehicleInfo: Record<string, any> = {};
      routeOptions.forEach(opt => {
        if (opt.vehicleInputs && opt.vehicleInputs.model && opt.vehicleInputs.company) {
          vehicleInfo[opt.id] = opt.vehicleInputs;
        }
      });

      const response = await fetch(api.routesOptions(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromLocation,
          to: toLocation,
          vehicleInfo,
          fromCoords: (window as any).__fromCoords,
          toCoords: (window as any).__toCoords
        })
      });

      const data = await response.json();
      if (data.success && data.options) {
        // Merge cost/co2/time from API back into existing options without losing inputs
        setRouteOptions(prev => prev.map(opt => {
          const fresh = data.options.find((o: any) => o.id === opt.id);
          return fresh ? {
            ...opt,
            time: fresh.time,
            distance: fresh.distance,
            co2: fresh.co2,
            cost: fresh.cost,
            requiresVehicleDetails: fresh.requiresVehicleDetails
          } : opt;
        }));
      }
    } catch (error) {
      console.error('Error recalculating routes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = async (newSortBy: string) => {
    setSortBy(newSortBy);
    setLoading(true);
    
    try {
      const response = await fetch(api.routesSort(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          routes: routeOptions,
          criteria: 'lowest-co2'
        })
      });

      const data = await response.json();
      if (data.success) {
        setRouteOptions(data.routes);
      }
    } catch (error) {
      console.error('Error sorting routes:', error);
      // Fallback to client-side sorting
      let sortedRoutes = [...routeOptions];
      // Eco Transport: sort by lowest CO2
      sortedRoutes.sort((a, b) => {
        const aCo2 = parseInt(a.co2.replace('g CO₂', '').replace('g','')) || 0;
        const bCo2 = parseInt(b.co2.replace('g CO₂', '').replace('g','')) || 0;
        return aCo2 - bCo2;
      });
      
      // Mark first route as best
      sortedRoutes.forEach((route, index) => {
        route.isBest = index === 0;
      });
      
      setRouteOptions(sortedRoutes);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTransport = (selectedOption: RouteOption) => {
    // Navigate to route details page with selected transport mode
    // Normalize transport mode for accurate storage
    const transportMode = selectedOption.id === 'auto' ? 'auto' : 
                         selectedOption.id === 'car' ? 'car' : 
                         selectedOption.id === 'cycling' ? 'cycling' : 
                         selectedOption.id === 'walking' ? 'walking' :
                         selectedOption.id === 'bus' ? 'bus' :
                         selectedOption.id === 'metro' ? 'metro' :
                         selectedOption.id === 'train' ? 'metro' : // Map train to metro
                         selectedOption.id === 'bike' ? 'bike' : 'car';
    
    // Get vehicle data if available for this transport mode
    // Check if vehicle has been recognized (has model and company) or has manual inputs
    const vehicleInputs = selectedOption.vehicleInputs;
    const hasVehicleData = (selectedOption.id === 'car' || selectedOption.id === 'bike') && 
                           vehicleInputs && 
                           vehicleInputs.model && 
                           vehicleInputs.company;
    
    const vehicleData = hasVehicleData && vehicleInputs
      ? {
          vehicleInputs: {
            model: vehicleInputs.model,
            company: vehicleInputs.company,
            mileage: vehicleInputs.mileage || '',
            fuelType: vehicleInputs.fuelType || 'petrol'
          }
        }
      : undefined;
    
    // Store vehicle data in sessionStorage so route details page can access it
    if (vehicleData) {
      console.log('[RouteOptions] Storing vehicle data for route details:', vehicleData);
      sessionStorage.setItem('routeVehicleData', JSON.stringify({
        transportMode,
        vehicleData
      }));
      
      // Also store vehicle specs if available
      if (selectedOption.recognizedSpecs) {
        sessionStorage.setItem('routeVehicleSpecs', JSON.stringify({
          transportMode,
          specs: selectedOption.recognizedSpecs
        }));
      }
    } else {
      console.log('[RouteOptions] No vehicle data to store, removing from sessionStorage');
      sessionStorage.removeItem('routeVehicleData');
      sessionStorage.removeItem('routeVehicleSpecs');
    }
    
    // Navigate with state
    const fromC: any = (window as any).__fromCoords;
    const toC: any = (window as any).__toCoords;
    const coordParams = fromC && toC 
      ? `&fromLat=${fromC.lat}&fromLng=${fromC.lng}&toLat=${toC.lat}&toLng=${toC.lng}`
      : '';
    window.location.href = `/route-details?transportMode=${transportMode}&from=${encodeURIComponent(fromLocation)}&to=${encodeURIComponent(toLocation)}${coordParams}`;
  };

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark">
      {/* Header */}
      <div className="flex items-center p-4 pb-2 justify-between bg-background-light dark:bg-background-dark">
        <div className="flex w-12 items-center justify-start">
          <Link to="/" className="flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-full h-12 bg-transparent text-secondary dark:text-white gap-2 text-base font-bold leading-normal tracking-[0.015em] min-w-0 p-0">
            <span className="material-symbols-outlined text-4xl">arrow_back</span>
          </Link>
        </div>
        <h1 className="text-xl font-bold leading-tight tracking-[-0.015em] flex-1 text-center text-text-light dark:text-text-dark">
          Eco-Route
        </h1>
        <div className="flex items-center gap-4 justify-end">
          <ThemeToggle />
        </div>
      </div>

      {/* Route Title */}
      <div className="px-4 py-3">
        <h2 className="text-gray-900 dark:text-white tracking-light text-xl md:text-2xl font-bold leading-tight text-left pb-3 pt-5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-gray-600 dark:text-gray-400 text-sm md:text-base font-normal">From:</span>
              <span className="text-gray-900 dark:text-white">{formatLocationName(fromLocation)}</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-gray-600 dark:text-gray-400 text-sm md:text-base font-normal">To:</span>
              <span className="text-gray-900 dark:text-white">{formatLocationName(toLocation)}</span>
            </div>
          </div>
        </h2>
      </div>

      {/* Sort Options */}
      <div className="flex px-4 py-3">
        <div className="flex h-10 flex-1 items-center justify-center rounded-lg bg-gray-200 dark:bg-[#23482f] p-1">
          {['Eco Transport'].map((option) => (
            <label key={option} className="flex cursor-pointer h-full grow items-center justify-center overflow-hidden rounded-lg px-2 has-[:checked]:bg-primary has-[:checked]:shadow-[0_0_4px_rgba(0,0,0,0.1)] has-[:checked]:text-white text-gray-900 dark:text-white text-sm font-medium leading-normal">
              <span className="truncate">{option}</span>
              <input 
                className="invisible w-0" 
                name="sort-options" 
                type="radio" 
                value={option}
                checked={sortBy === option}
                onChange={(e) => handleSort(e.target.value)}
              />
            </label>
          ))}
        </div>
      </div>

      {/* Route Options */}
      <div className="flex flex-col gap-4 p-4">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="loading-spinner"></div>
            <span className="ml-3 text-gray-600 dark:text-gray-300">Finding best routes...</span>
          </div>
        ) : (
          routeOptions.map((option) => (
          <div 
            key={option.id}
            className={`relative flex flex-col gap-2 bg-white dark:bg-gray-800/50 p-4 pt-8 rounded-xl border transition-all hover:shadow-lg ${
              option.isBest ? 'border-primary shadow-lg' : 'border-gray-200 dark:border-gray-700 hover:border-primary/50'
            }`}
          >
            {option.isBest && (
              <div className="absolute top-2 right-2 bg-accent text-white text-xs font-bold px-2 py-1 rounded-full">
                Best Option
              </div>
            )}
            
            {/* View on Map button */}
            <div className="absolute top-2 left-2">
              <button 
                onClick={() => handleSelectTransport(option)}
                className="flex items-center gap-1 px-2 py-1 bg-primary text-white text-xs font-medium rounded-lg hover:bg-primary/90 transition-colors"
              >
                <span className="material-symbols-outlined text-sm">map</span>
                View Map
              </button>
            </div>
            
            <div className="flex items-center gap-4">
              <div className={`text-white flex items-center justify-center rounded-lg ${
                option.isBest ? 'bg-primary' : 'bg-primary/20'
              } shrink-0 size-12`}>
                <span className="material-symbols-outlined text-3xl">{option.icon}</span>
              </div>
              
              <div className="flex-1">
                <p className="text-gray-900 dark:text-white text-2xl font-bold leading-normal">
                  {option.time}
                </p>
                <p className="text-secondary dark:text-gray-400 text-sm font-normal">
                  {option.distance}
                </p>
              </div>
              
              <div className="text-right">
                <p className={`text-xl font-bold ${option.requiresVehicleDetails ? 'text-gray-400' : 'text-primary'}`}>
                  {option.co2}
                </p>
                <div className="flex items-center gap-1 justify-end mt-1">
                  <p className={`text-sm ${option.requiresVehicleDetails ? 'text-gray-400' : 'text-secondary dark:text-gray-400'}`}>
                    Cost Estimate: {option.cost}
                  </p>
                  <div className="group relative">
                    <span className="material-symbols-outlined text-sm text-secondary dark:text-gray-400 cursor-pointer">
                      info
                    </span>
                    <div className="absolute bottom-full right-0 mb-2 w-56 bg-gray-700 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      {option.requiresVehicleDetails 
                        ? 'Enter vehicle details (Company, Model, Mileage, Fuel Type) to see accurate cost and emissions'
                        : 'Based on local fuel price, your mileage & fuel type.'
                      }
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Vehicle Inputs for relevant transport modes */}
            {option.vehicleInputs && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-3 mt-4">
                {option.requiresVehicleDetails && (
                  <div className="mb-3 p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200 font-medium">
                      Enter vehicle details to see accurate cost and emissions
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-500 dark:text-gray-400" htmlFor={`${option.id}-model`}>
                      Model
                    </label>
                    <input 
                      className="h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm" 
                      id={`${option.id}-model`} 
                      placeholder="e.g. FX 3" 
                      type="text"
                      value={option.vehicleInputs.model}
                      onChange={(e) => handleVehicleInputChange(option.id, 'model', e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-500 dark:text-gray-400" htmlFor={`${option.id}-company`}>
                      Company
                    </label>
                    <input 
                      className="h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm" 
                      id={`${option.id}-company`} 
                      placeholder="e.g. Honda" 
                      type="text"
                      value={option.vehicleInputs.company}
                      onChange={(e) => handleVehicleInputChange(option.id, 'company', e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-500 dark:text-gray-400" htmlFor={`${option.id}-mileage`}>
                      Mileage
                    </label>
                    <input 
                      className="h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm" 
                      id={`${option.id}-mileage`} 
                      placeholder="e.g. 35" 
                      type="text"
                      value={option.vehicleInputs.mileage}
                      onChange={(e) => handleVehicleInputChange(option.id, 'mileage', e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-500 dark:text-gray-400" htmlFor={`${option.id}-fuel`}>
                      Fuel Type
                    </label>
                    <select
                      id={`${option.id}-fuel`}
                      className="h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      value={option.vehicleInputs.fuelType || ''}
                      onChange={(e) => handleVehicleInputChange(option.id, 'fuelType', e.target.value)}
                    >
                      <option value="">Select fuel</option>
                      <option value="petrol">Petrol</option>
                      <option value="diesel">Diesel</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="electric">Electric</option>
                    </select>
                  </div>
                </div>
                {/* Vehicle Recognition Button */}
                {option.vehicleInputs && option.vehicleInputs.model && option.vehicleInputs.company && (
                  <div className="mt-3">
                    <button 
                      onClick={() => handleVehicleRecognition(option.id)}
                      className="w-full flex items-center justify-center gap-2 bg-primary/10 hover:bg-primary/20 text-primary font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={option.recognitionResult?.status === 'loading'}
                    >
                      {option.recognitionResult?.status === 'loading' ? (
                        <>
                          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                          <span>Recognizing...</span>
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-sm">auto_awesome</span>
                          <span>Recognize Vehicle</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
                
                {/* Recognition Result Display */}
                {option.recognitionResult && (
                  <div className={`mt-4 p-3 rounded-lg border ${
                    option.recognitionResult.status === 'success' ? 'bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-700 text-green-800 dark:text-green-200' : 
                    option.recognitionResult.status === 'error' ? 'bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-700 text-red-800 dark:text-red-200' : ''
                  }`}>
                    <p className="font-semibold mb-2">{option.recognitionResult.message}</p>
                    
                    {/* Display Specs on Success */}
                    {option.recognitionResult.status === 'success' && option.recognizedSpecs && (
                      <div className="space-y-1 text-xs border-t border-current border-opacity-20 pt-2 mt-2">
                        <p><strong>Engine:</strong> {option.recognizedSpecs.engine}</p>
                        <p><strong>Power:</strong> {option.recognizedSpecs.power}</p>
                        <p><strong>Torque:</strong> {option.recognizedSpecs.torque}</p>
                        <p><strong>Transmission:</strong> {option.recognizedSpecs.transmission}</p>
                        {option.recognizedSpecs.bore && <p><strong>Bore x Stroke:</strong> {option.recognizedSpecs.bore}</p>}
                        {option.recognizedSpecs.emissionStandard && <p><strong>Emission:</strong> {option.recognizedSpecs.emissionStandard}</p>}
                        <p><strong>Mileage:</strong> {option.vehicleInputs?.mileage || option.recognizedSpecs.mileage}</p>
                        <p><strong>Fuel Type:</strong> {option.recognizedSpecs.fuelType}</p>
                        <p><strong>Category:</strong> {option.recognizedSpecs.category}</p>
                      </div>
                    )}

                    {/* Display Suggestion on Error */}
                    {option.recognitionResult.status === 'error' && option.recognitionResult.suggestion && (
                       <div className="border-t border-current border-opacity-20 pt-2 mt-2">
                        <p className="font-semibold">💡 Suggestion:</p>
                        <p><strong>Brand:</strong> {option.recognitionResult.suggestion.brand}</p>
                        <p><strong>Model:</strong> {option.recognitionResult.suggestion.model}</p>
                        <p><strong>Year:</strong> {option.recognitionResult.suggestion.year}</p>
                        <p><strong>Type:</strong> {option.recognitionResult.suggestion.type}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          ))
        )}
      </div>

      {/* Action Buttons */}
      <div className="p-4 bg-background-light dark:bg-background-dark space-y-3">
        {/* Show calculate button only if there are vehicle inputs that need calculation */}
        {routeOptions.some(opt => opt.vehicleInputs && opt.vehicleInputs.model && opt.vehicleInputs.company) && (
          <button 
            onClick={handleCalculate}
            className="w-full flex items-center justify-center gap-2 h-12 px-6 bg-accent text-white rounded-lg text-base font-bold shadow-lg hover:bg-accent/90 transition-colors"
          >
            <span className="material-symbols-outlined">route</span>
            Recalculate with Vehicle Details
          </button>
        )}
        <p className="text-center text-sm text-gray-500 dark:text-gray-400">
          Enter vehicle details above, then click "View Map" to see detailed route
        </p>
      </div>
    </div>
  );
};

export default RouteOptionsPage;
