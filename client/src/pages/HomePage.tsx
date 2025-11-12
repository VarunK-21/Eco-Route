import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import VehicleSelector from '../components/VehicleSelector';
import { loadGoogleMaps } from '../utils/googleMapsLoader';
import { SavedVehicle, supabase } from '../utils/supabase';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [fromLocation, setFromLocation] = useState('');
  const [toLocation, setToLocation] = useState('');
  const [fromCoords, setFromCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [toCoords, setToCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [fromPredictions, setFromPredictions] = useState<Array<{ description: string; place_id: string }>>([]);
  const [toPredictions, setToPredictions] = useState<Array<{ description: string; place_id: string }>>([]);
  const [showFromPredictions, setShowFromPredictions] = useState(false);
  const [showToPredictions, setShowToPredictions] = useState(false);
  const [, setCurrentLocation] = useState<{lat: number, lng: number} | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<SavedVehicle | null>(null);
  const fetchedVehicleIdRef = useRef<string | null>(null);

  // Fetch full vehicle data with specs when a vehicle is selected
  useEffect(() => {
    const fetchVehicleWithSpecs = async () => {
      // Always fetch full vehicle data when a vehicle is selected to ensure we have latest specs
      if (selectedVehicle?.id && fetchedVehicleIdRef.current !== selectedVehicle.id) {
        try {
          fetchedVehicleIdRef.current = selectedVehicle.id;
          
          const { data, error } = await supabase
            .from('vehicles')
            .select('*')
            .eq('id', selectedVehicle.id)
            .single();

          if (error) {
            fetchedVehicleIdRef.current = null; // Reset on error so we can retry
            // Even if there's an error, we can still use the vehicle data we have
            return;
          }

          if (data) {
            // Update selectedVehicle with full data including specs
            setSelectedVehicle(data as SavedVehicle);
          }
        } catch (error) {
          console.error('[HomePage] Error fetching vehicle:', error);
          fetchedVehicleIdRef.current = null; // Reset on error so we can retry
        }
      }
    };

    fetchVehicleWithSpecs();
  }, [selectedVehicle?.id]);

  // Reset ref when vehicle is deselected
  useEffect(() => {
    if (!selectedVehicle) {
      fetchedVehicleIdRef.current = null;
    }
  }, [selectedVehicle]);

  const fromInputRef = useRef<HTMLInputElement | null>(null);
  const toInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize Google Maps (Places library)
  useEffect(() => {
    const init = async () => {
      await loadGoogleMaps(process.env.REACT_APP_GOOGLE_MAPS_API_KEY || '');
      // nothing else to wire; we use AutocompleteService below
    };
    init();
  }, []);

  // Get user's current location
  const getCurrentLocation = () => {
    setIsGettingLocation(true);
    if (!navigator.geolocation) {
      setIsGettingLocation(false);
      alert('Geolocation is not supported by this browser.');
      return;
    }

    const samples: Array<{ lat: number; lng: number; accuracy: number; timestamp: number }> = [];
    let bestSample: { lat: number; lng: number; accuracy: number } | null = null;
    let watchId: number | null = null;

    const finalize = () => {
      if (watchId !== null) {
        try { navigator.geolocation.clearWatch(watchId); } catch {}
      }
      
      // Find the best sample (lowest accuracy, but also consider recent samples)
      if (samples.length === 0) {
        setIsGettingLocation(false);
        alert('Unable to get your location. Please enable location permissions or type your starting point manually.');
        return;
      }

      // Sort by accuracy, but prefer samples with accuracy <= 100m
      const goodSamples = samples.filter(s => s.accuracy <= 100);
      const sorted = (goodSamples.length > 0 ? goodSamples : samples).sort((a, b) => a.accuracy - b.accuracy);
      bestSample = sorted[0];
      
      const { lat, lng, accuracy } = bestSample;
      console.log('[Geo] Final location:', { lat, lng, accuracy: `${accuracy.toFixed(1)}m`, totalSamples: samples.length });
      
      setCurrentLocation({ lat, lng });
      setFromCoords({ lat, lng });
      
      loadGoogleMaps(process.env.REACT_APP_GOOGLE_MAPS_API_KEY || '').then((google) => {
        if (!google?.maps) {
          setFromLocation(`Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`);
          setIsGettingLocation(false);
          return;
        }

        const geocoder = new google.maps.Geocoder();
        
        // Reverse geocode to get address
        geocoder.geocode({ location: { lat, lng } }, (results: any, status: any) => {
          console.log('[Geo] Reverse geocode status:', status, 'results count:', results?.length || 0);
          
          if (status === 'OK' && results && results.length > 0) {
            // Try to find a result with a building name or specific place
            // Priority: premise > subpremise > establishment > point_of_interest > street_address > others
            const typePriority = ['premise', 'subpremise', 'establishment', 'point_of_interest', 'street_address'];
            
            let bestResult = results.find((r: any) => {
              const types = r.types || [];
              return types.some((t: string) => typePriority.includes(t));
            });
            
            // If no specific place found, try to find one with a name
            if (!bestResult) {
              bestResult = results.find((r: any) => {
                // Check if this result has address_components that suggest a named place
                const components = r.address_components || [];
                return components.some((ac: any) => 
                  ac.types.some((t: string) => ['premise', 'subpremise', 'establishment'].includes(t))
                );
              });
            }
            
            // Fallback to first result
            if (!bestResult) {
              bestResult = results[0];
            }
            
            const addr = bestResult.formatted_address;
            const placeId = bestResult.place_id;
            
            console.log('[Geo] Selected result:', {
              formatted_address: addr,
              place_id: placeId,
              types: bestResult.types
            });
            
            // Try to get place details for building name
            if (placeId && google.maps.places) {
              const svc = new google.maps.places.PlacesService(document.createElement('div'));
              svc.getDetails({ 
                placeId, 
                fields: ['name', 'formatted_address', 'address_components', 'geometry', 'types']
              }, (det: any, dStatus: any) => {
                console.log('[Places] getDetails status:', dStatus, 'detail:', det);
                
                if (dStatus === 'OK' && det) {
                  const placeName = det.name;
                  const placeAddr = det.formatted_address || addr;
                  const placeTypes = det.types || [];
                  
                  // Check if this is a meaningful named place (not just a street)
                  const isNamedPlace = placeTypes.some((t: string) => 
                    ['premise', 'subpremise', 'establishment', 'point_of_interest'].includes(t)
                  );
                  
                  // If we have a specific place name and it's a named place, prepend it
                  if (placeName && isNamedPlace && placeName !== placeAddr && !placeAddr.includes(placeName)) {
                    // Check if it's not just a street name
                    const addressComponents = det.address_components || [];
                    const isStreetName = addressComponents.some((ac: any) => 
                      ac.types.includes('route') && (ac.long_name === placeName || ac.short_name === placeName)
                    );
                    
                    if (!isStreetName) {
                      setFromLocation(`${placeName}, ${placeAddr}`);
                    } else {
                      setFromLocation(placeAddr);
                    }
                  } else {
                    setFromLocation(placeAddr);
                  }
                } else {
                  setFromLocation(addr);
                }
                setIsGettingLocation(false);
              });
            } else {
              setFromLocation(addr);
              setIsGettingLocation(false);
            }
          } else {
            console.warn('[Geo] Reverse geocode failed, using coordinates');
            setFromLocation(`Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`);
            setIsGettingLocation(false);
          }
        });
      }).catch((err) => {
        console.error('[Geo] Error loading Google Maps:', err);
        setFromLocation(`Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`);
        setIsGettingLocation(false);
      });
    };

    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const timestamp = Date.now();
        console.log('[Geo] Sample:', { 
          lat: latitude.toFixed(6), 
          lng: longitude.toFixed(6), 
          accuracy: `${accuracy.toFixed(1)}m`,
          timestamp 
        });
        
        samples.push({ lat: latitude, lng: longitude, accuracy, timestamp });
        
        // If we get a very accurate reading (<= 20m), finalize immediately
        if (accuracy <= 20 && samples.length >= 2) {
          console.log('[Geo] High accuracy achieved, finalizing...');
          finalize();
        }
      },
      (error) => {
        console.error('[Geo] Error getting location:', error);
        if (samples.length > 0) {
          // If we have some samples, use them
          console.log('[Geo] Using available samples despite error');
          finalize();
        } else {
          setIsGettingLocation(false);
          alert('Unable to get your location. Please enable location permissions in your browser settings or type your starting point manually.');
        }
      },
      { 
        enableHighAccuracy: true, 
        timeout: 30000, 
        maximumAge: 0 
      }
    );

    // Finalize after 10 seconds or when we have enough good samples
    setTimeout(() => {
      if (samples.length > 0) {
        finalize();
      } else {
        setIsGettingLocation(false);
        alert('Location detection is taking too long. Please type your starting point manually.');
      }
    }, 10000);
  };

  // OpenStreetMap search removed; Google Places Autocomplete is used instead

  // Fetch predictions helpers (uses AutocompleteService)
  const fetchPredictions = (input: string, set: (p: Array<{ description: string; place_id: string }>) => void) => {
    if (!input || input.length < 2) {
      set([]);
      return;
    }
    const google = (window as any).google as any;
    if (!google?.maps?.places) return;
    const service = new google.maps.places.AutocompleteService();
    const bias = fromCoords ? { center: { lat: fromCoords.lat, lng: fromCoords.lng }, radius: 20000 } : undefined;
    service.getPlacePredictions({ input, locationBias: bias }, (preds: any[], status: any) => {
      console.debug('[Places] getPlacePredictions status:', status, 'input:', input, 'bias:', bias);
      if (status !== 'OK' || !preds) {
        set([]);
        return;
      }
      console.debug('[Places] predictions:', preds);
      set(preds.map(p => ({ description: p.description, place_id: p.place_id })));
    });
  };

  const resolvePlaceId = (placeId: string, onResult: (addr: string, lat: number, lng: number) => void) => {
    const google = (window as any).google as any;
    if (!google?.maps) return;
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ placeId }, (results: any, status: any) => {
      console.debug('[Places] resolvePlaceId status:', status, 'placeId:', placeId, 'results:', results);
      if (status === 'OK' && results && results[0]) {
        const loc = results[0].geometry?.location;
        const addr = results[0].formatted_address;
        if (loc && addr) onResult(addr, loc.lat(), loc.lng());
      }
    });
  };

  // Handle from location input
  const handleFromLocationChange = (value: string) => {
    setFromLocation(value);
    fetchPredictions(value, setFromPredictions);
    setShowFromPredictions(true);
  };

  // Handle to location input
  const handleToLocationChange = (value: string) => {
    setToLocation(value);
    fetchPredictions(value, setToPredictions);
    setShowToPredictions(true);
  };

  // Google Autocomplete handles selection; no manual suggestions

  const handleFindRoute = async () => {
    if (!fromLocation || !toLocation) {
      alert('Please enter both starting point and destination');
      return;
    }

    // If a vehicle is selected, go directly to route details
    if (selectedVehicle) {
      const transportMode = selectedVehicle.vehicle_type; // 'car' or 'bike'
      
      // Store vehicle data for route details page
      sessionStorage.setItem('routeVehicleData', JSON.stringify({
        transportMode,
        vehicleData: {
          vehicleInputs: {
            model: selectedVehicle.model,
            company: selectedVehicle.brand,
            mileage: selectedVehicle.mileage || '',
            fuelType: selectedVehicle.fuel_type
          }
        }
      }));

      // Store vehicle specs (always include brand, model, fuelType, and mileage for display)
      // Merge any existing specs from database with basic vehicle info
      const specsToStore: any = selectedVehicle.specs ? { ...selectedVehicle.specs } : {};
      
      // Always include brand, model, fuelType, and mileage for display (override any existing values)
      specsToStore.brand = selectedVehicle.brand;
      specsToStore.model = selectedVehicle.model;
      specsToStore.fuelType = selectedVehicle.fuel_type;
      if (selectedVehicle.mileage) {
        specsToStore.mileage = selectedVehicle.mileage;
      }
      
      // Always store specs (even if just basic info) so they can be displayed on route details page
      const specsData = {
        transportMode,
        specs: specsToStore
      };
      
      sessionStorage.setItem('routeVehicleSpecs', JSON.stringify(specsData));

      // Store coordinates globally for backend
      if (fromCoords && toCoords) {
        (window as any).__fromCoords = fromCoords;
        (window as any).__toCoords = toCoords;
      }

      // Navigate directly to route details
      const coordParams = fromCoords && toCoords 
        ? `?from=${encodeURIComponent(fromLocation)}&to=${encodeURIComponent(toLocation)}&transportMode=${transportMode}&fromLat=${fromCoords.lat}&fromLng=${fromCoords.lng}&toLat=${toCoords.lat}&toLng=${toCoords.lng}`
        : `?from=${encodeURIComponent(fromLocation)}&to=${encodeURIComponent(toLocation)}&transportMode=${transportMode}`;
      
      navigate(`/route-details${coordParams}`);
    } else {
      // Normal flow: navigate to route options page
      navigate('/route-options', { 
        state: { 
          from: fromLocation, 
          to: toLocation,
          fromLat: fromCoords?.lat,
          fromLng: fromCoords?.lng,
          toLat: toCoords?.lat,
          toLng: toCoords?.lng
        } 
      });
    }
  };

  return (
    <div className="bg-background-light dark:bg-background-dark font-display text-text-light dark:text-text-dark">
      {/* Header */}
      <header className="flex justify-between items-center px-4 md:px-8 py-4 bg-background-light dark:bg-background-dark">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-3xl">compost</span>
          <span className="text-xl font-bold">Eco-Route</span>
        </div>
        <button className="md:hidden">
          <span className="material-symbols-outlined">menu</span>
        </button>
        <div className="flex items-center gap-4">
          <nav className="hidden md:flex gap-6 items-center">
            <Link to="/about" className="text-gray-600 dark:text-gray-300 hover:text-primary">About</Link>
            <Link to="/features" className="text-gray-600 dark:text-gray-300 hover:text-primary">Features</Link>
            <Link to="/dashboard" className="bg-primary text-background-dark font-bold py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors">
              Dashboard
            </Link>
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <div className="relative flex h-auto min-h-[80vh] w-full flex-col bg-background-light dark:bg-background-dark group/design-root overflow-x-hidden">
          <div className="@container">
            <div className="@[480px]:p-4">
              <div 
                className="flex min-h-[480px] flex-col gap-6 bg-cover bg-center bg-no-repeat @[480px]:gap-8 items-center justify-center p-4" 
                style={{
                  backgroundImage: `linear-gradient(to bottom, rgba(246, 248, 246, 0.1) 0%, rgba(16, 34, 22, 0.4) 100%), url("https://images.unsplash.com/photo-1449824913935-59a10b8d2000?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80")`
                }}
              >
                <div className="flex flex-col gap-4 text-center">
                  <h1 className="text-white text-4xl md:text-6xl font-black leading-tight tracking-tight">
                    Travel Greener, Smarter.
                  </h1>
                  <h2 className="text-white text-base md:text-lg font-normal leading-normal max-w-2xl">
                    Eco-Route calculates the most carbon-efficient transport routes to help you reduce your environmental impact.
                  </h2>
                </div>

                {/* Route Input Card */}
                <div className="w-full max-w-2xl bg-background-light/90 dark:bg-background-dark/90 p-4 rounded-xl shadow-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-2 relative">
                      <span className="text-sm font-bold text-gray-700 dark:text-gray-300">From</span>
                      <div className="flex items-center gap-2 border border-gray-300 dark:border-gray-700 rounded-lg p-2">
                        <button 
                          onClick={getCurrentLocation}
                          disabled={isGettingLocation}
                          className="material-symbols-outlined text-gray-500 hover:text-primary cursor-pointer"
                          title="Use current location"
                        >
                          {isGettingLocation ? 'refresh' : 'my_location'}
                        </button>
                        <input 
                          className="form-input w-full bg-transparent focus:outline-none text-gray-800 dark:text-white" 
                          placeholder="Enter your starting point" 
                          type="text"
                          ref={fromInputRef}
                          value={fromLocation}
                          onChange={(e) => handleFromLocationChange(e.target.value)}
                          
                        />
                      </div>
                      {showFromPredictions && fromPredictions.length > 0 && (
                        <div className="absolute top-full left-0 right-0 z-10 mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-56 overflow-y-auto">
                          {fromPredictions.map((p, idx) => (
                            <div
                              key={p.place_id}
                              className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-200 dark:border-gray-600 last:border-b-0"
                              onMouseDown={() => {
                                resolvePlaceId(p.place_id, (addr, lat, lng) => {
                                  setFromLocation(addr);
                                  setFromCoords({ lat, lng });
                                  setShowFromPredictions(false);
                                });
                              }}
                            >
                              <div className="text-sm text-gray-900 dark:text-white">{p.description}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </label>
                    
                    <label className="flex flex-col gap-2 relative">
                      <span className="text-sm font-bold text-gray-700 dark:text-gray-300">To</span>
                      <div className="flex items-center gap-2 border border-gray-300 dark:border-gray-700 rounded-lg p-2">
                        <span className="material-symbols-outlined text-gray-500">location_on</span>
                        <input 
                          className="form-input w-full bg-transparent focus:outline-none text-gray-800 dark:text-white" 
                          placeholder="Enter your destination" 
                          type="text"
                          ref={toInputRef}
                          value={toLocation}
                          onChange={(e) => handleToLocationChange(e.target.value)}
                          
                        />
                      </div>
                      {showToPredictions && toPredictions.length > 0 && (
                        <div className="absolute top-full left-0 right-0 z-10 mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-56 overflow-y-auto">
                          {toPredictions.map((p) => (
                            <div
                              key={p.place_id}
                              className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-200 dark:border-gray-600 last:border-b-0"
                              onMouseDown={() => {
                                resolvePlaceId(p.place_id, (addr, lat, lng) => {
                                  setToLocation(addr);
                                  setToCoords({ lat, lng });
                                  setShowToPredictions(false);
                                });
                              }}
                            >
                              <div className="text-sm text-gray-900 dark:text-white">{p.description}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </label>
                  </div>
                  
                  {/* Vehicle Selector - Optional */}
                  <div className="md:col-span-2 mt-4">
                    <label className="flex flex-col gap-2">
                      <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
                        Vehicle (Optional)
                      </span>
                      <div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg p-3">
                        <VehicleSelector 
                          onSelectVehicle={setSelectedVehicle}
                          selectedVehicleId={selectedVehicle?.id}
                        />
                      </div>
                    </label>
                  </div>
                  
                  <button 
                    onClick={handleFindRoute}
                    className="w-full md:col-span-2 mt-4 flex items-center justify-center gap-2 bg-primary text-background-dark font-bold py-3 px-6 rounded-lg text-lg hover:bg-primary/90 transition-colors"
                  >
                    <span className="material-symbols-outlined">search</span>
                    Find Route
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* How it Works Section */}
        <div className="flex flex-col gap-10 px-4 py-16 md:py-24 @container bg-background-light dark:bg-background-dark">
          <div className="flex flex-col gap-6 text-center max-w-3xl mx-auto">
            <div className="flex flex-col gap-4">
              <h1 className="text-gray-900 dark:text-white text-3xl md:text-4xl font-bold leading-tight tracking-tight">
                How it Works
              </h1>
              <p className="text-gray-600 dark:text-gray-300 text-base md:text-lg leading-normal">
                Planning your eco-friendly journey is simple with Eco-Route. Follow these three easy steps to find the most sustainable route for your travels.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {/* Step 1 */}
            <div className="flex flex-col items-center text-center gap-4 rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-surface-dark p-6">
              <div className="bg-primary/20 p-4 rounded-full">
                <span className="material-symbols-outlined text-primary text-4xl">edit_location_alt</span>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="text-gray-900 dark:text-white text-xl font-bold leading-tight">Enter Your Route</h2>
                <p className="text-gray-500 dark:text-gray-400 text-base font-normal leading-normal">Simply input your starting point and destination into our intuitive search bar.</p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col items-center text-center gap-4 rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-surface-dark p-6">
              <div className="bg-primary/20 p-4 rounded-full">
                <span className="material-symbols-outlined text-primary text-4xl">compost</span>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="text-gray-900 dark:text-white text-xl font-bold leading-tight">Compare Carbon Emissions</h2>
                <p className="text-gray-500 dark:text-gray-400 text-base font-normal leading-normal">Our advanced algorithm calculates and compares the carbon footprint of various transport modes.</p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col items-center text-center gap-4 rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-surface-dark p-6">
              <div className="bg-primary/20 p-4 rounded-full">
                <span className="material-symbols-outlined text-primary text-4xl">check_circle</span>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="text-gray-900 dark:text-white text-xl font-bold leading-tight">Choose the Greenest Option</h2>
                <p className="text-gray-500 dark:text-gray-400 text-base font-normal leading-normal">Select the route with the lowest carbon emissions and enjoy a more sustainable journey.</p>
              </div>
            </div>
          </div>

          {/* Removed Try Now and Explore Features per request */}
        </div>

        {/* CTA Section */}
        <div className="@container bg-white dark:bg-background-dark/50">
          <div className="flex flex-col justify-center items-center gap-6 px-4 py-16 md:py-24 text-center">
            <div className="flex flex-col gap-2">
              <h1 className="text-gray-900 dark:text-white text-3xl md:text-4xl font-bold leading-tight tracking-tight max-w-xl">
                Ready to make a difference?
              </h1>
              <p className="text-gray-600 dark:text-gray-300 text-base md:text-lg leading-normal max-w-xl">
                Create a free account to save your favorite routes and track your carbon savings over time.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="flex min-w-[150px] items-center justify-center rounded-lg bg-primary text-background-dark text-base font-bold py-3 px-6 hover:bg-primary/90 transition-colors"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="flex flex-col gap-8 px-5 py-12 text-center bg-background-light dark:bg-background-dark @container">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
            <button className="text-gray-600 dark:text-gray-400 hover:text-primary text-base font-normal leading-normal">About Us</button>
            <button className="text-gray-600 dark:text-gray-400 hover:text-primary text-base font-normal leading-normal">Contact</button>
            <button className="text-gray-600 dark:text-gray-400 hover:text-primary text-base font-normal leading-normal">Privacy Policy</button>
          </div>
          <div className="flex flex-wrap justify-center gap-6">
            <button className="w-6 h-6 text-gray-500 dark:text-gray-400 hover:text-primary" type="button">
              <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
                <path clipRule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" fillRule="evenodd"></path>
              </svg>
            </button>
            <button className="w-6 h-6 text-gray-500 dark:text-gray-400 hover:text-primary" type="button">
              <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.71v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84"></path>
              </svg>
            </button>
            <button className="w-6 h-6 text-gray-500 dark:text-gray-400 hover:text-primary" type="button">
              <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
                <path clipRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.024.06 1.378.06 3.808s-.012 2.784-.06 3.808c-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.024.048-1.378.06-3.808.06s-2.784-.013-3.808-.06c-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.048-1.024-.06-1.378-.06-3.808s.012-2.784.06-3.808c.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 016.345 2.525c.636-.247 1.363-.416 2.427-.465C9.793 2.013 10.147 2 12.315 2zm-1.002 3.705a.75.75 0 100 1.5h2.004a.75.75 0 100-1.5H11.313zM12 10.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM8.5 14a3.5 3.5 0 117 0 3.5 3.5 0 01-7 0z" fillRule="evenodd"></path>
              </svg>
            </button>
          </div>
          <p className="text-gray-500 dark:text-gray-400 text-sm font-normal leading-normal">© 2024 Eco-Route. All rights reserved.</p>
        </footer>
      </main>
    </div>
  );
};

export default HomePage;