import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { loadGoogleMaps } from '../utils/googleMapsLoader';
import { supabase } from '../utils/supabase';
import { api } from '../utils/api';

interface RouteDetails {
  id: string;
  from: string;
  to: string;
  transportMode: string;
  distance: string;
  duration: string;
  co2Emissions: string;
  savings: string;
  cost?: string;
  costValue?: number;
  steps: Array<{
    id: string;
    instruction: string;
    distance: string;
    icon: string;
    emissionLevel: string;
  }>;
  emissionsBreakdown: Array<{
    street: string;
    distance: string;
    percentage: number;
    emissionLevel: string;
  }>;
  polyline?: string;
  startLocation?: { lat: number; lng: number };
  endLocation?: { lat: number; lng: number };
  vehicleSpecs?: {
    brand?: string;
    model?: string;
    engine?: string;
    power?: string;
    torque?: string;
    transmission?: string;
    mileage?: string;
    fuelType?: string;
    emissionStandard?: string;
    bore?: string;
  };
}


const RouteDetailsPage: React.FC = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [routeDetails, setRouteDetails] = useState<RouteDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [vehicleSpecs, setVehicleSpecs] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  
  // Store route info for back navigation
  const [routeInfo, setRouteInfo] = useState<{
    from: string;
    to: string;
    fromLat?: number;
    fromLng?: number;
    toLat?: number;
    toLng?: number;
  } | null>(null);

         // Fetch route details from backend
         useEffect(() => {
           const fetchRouteDetails = async () => {
             try {
               // Get data from URL params or state
               const urlParams = new URLSearchParams(window.location.search);
              const from = urlParams.get('from') || location.state?.from;
              const to = urlParams.get('to') || location.state?.to;
              const transportMode = urlParams.get('transportMode') || location.state?.transportMode || 'car';
              console.debug('[RouteDetails] params:', { from, to, transportMode });
              const qFromLat = urlParams.get('fromLat');
              const qFromLng = urlParams.get('fromLng');
              const qToLat = urlParams.get('toLat');
              const qToLng = urlParams.get('toLng');
              
              // Store route info for back navigation
              setRouteInfo({
                from: from || '',
                to: to || '',
                fromLat: qFromLat ? parseFloat(qFromLat) : undefined,
                fromLng: qFromLng ? parseFloat(qFromLng) : undefined,
                toLat: qToLat ? parseFloat(qToLat) : undefined,
                toLng: qToLng ? parseFloat(qToLng) : undefined
              });
              
              if (qFromLat && qFromLng && qToLat && qToLng) {
                (window as any).__fromCoords = { lat: parseFloat(qFromLat), lng: parseFloat(qFromLng) };
                (window as any).__toCoords = { lat: parseFloat(qToLat), lng: parseFloat(qToLng) };
              }
               
               if (!from || !to) {
                 console.error('Missing route information');
                 setLoading(false);
                 return;
               }

              // Get vehicle data from sessionStorage if available
              let vehicleData = undefined;
              try {
                const storedVehicleData = sessionStorage.getItem('routeVehicleData');
                if (storedVehicleData) {
                  const parsed = JSON.parse(storedVehicleData);
                  // Only use vehicle data if it matches the current transport mode
                  if (parsed.transportMode === transportMode && parsed.vehicleData) {
                    vehicleData = parsed.vehicleData;
                  }
                }
                
                // Also get recognized specs from route options page or saved vehicle if available
                const storedSpecs = sessionStorage.getItem('routeVehicleSpecs');
                if (storedSpecs) {
                  try {
                    const parsedSpecs = JSON.parse(storedSpecs);
                    // If specs exist and current transportMode is car or bike, show them
                    if (parsedSpecs.specs && (transportMode === 'car' || transportMode === 'bike')) {
                      setVehicleSpecs(parsedSpecs.specs);
                    }
                  } catch (e) {
                    console.warn('[RouteDetails] Failed to parse vehicle specs:', e);
                  }
                }
              } catch (e) {
                console.warn('[RouteDetails] Failed to parse vehicle data from sessionStorage:', e);
              }

              console.debug('[RouteDetails] sending to backend with coords:', (window as any).__fromCoords, (window as any).__toCoords, 'vehicleData:', vehicleData);
                  const response = await fetch(api.routesDetails(), {
                 method: 'POST',
                 headers: {
                   'Content-Type': 'application/json',
                 },
                 body: JSON.stringify({
                   from,
                   to,
                  transportMode,
                  vehicleData,
                  // forward coords if present from RouteOptionsPage state
                  fromCoords: (window as any).__fromCoords,
                  toCoords: (window as any).__toCoords
                 })
               });

        const data = await response.json();
        if (data.success) {
          setRouteDetails(data.route);
          
          // Also check if backend returned vehicle specs
          if (data.route.vehicleSpecs) {
            setVehicleSpecs(data.route.vehicleSpecs);
          }
        }
      } catch (error) {
        console.error('Error fetching route details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRouteDetails();
  }, [location.state]);

  // Ensure vehicle specs persist and are displayed
  useEffect(() => {
    if (routeDetails && (routeDetails.transportMode === 'car' || routeDetails.transportMode === 'bike')) {
      // Re-check sessionStorage if specs are not already set
      if (!vehicleSpecs) {
        const storedSpecs = sessionStorage.getItem('routeVehicleSpecs');
        if (storedSpecs) {
          try {
            const parsedSpecs = JSON.parse(storedSpecs);
            // If specs exist and current transportMode is car or bike, show them
            if (parsedSpecs.specs && (routeDetails.transportMode === 'car' || routeDetails.transportMode === 'bike')) {
              setVehicleSpecs(parsedSpecs.specs);
            }
          } catch (e) {
            console.warn('[RouteDetails] Failed to re-parse vehicle specs:', e);
          }
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeDetails]);

  // Initialize map with route details (Google Maps)
  useEffect(() => {
    const init = async () => {
      if (!mapRef.current || mapInstance.current || !routeDetails) return;
      const google = await loadGoogleMaps(process.env.REACT_APP_GOOGLE_MAPS_API_KEY || '');
      if (!google?.maps) {
        console.error('Google Maps failed to load');
        return;
      }
      
      // Use polyline from backend if available, otherwise fall back to coordinates
      let routePath: any[] = [];
      let startPos: { lat: number; lng: number } | null = null;
      let endPos: { lat: number; lng: number } | null = null;
      
      console.log('[Map] Route details:', {
        hasPolyline: !!routeDetails.polyline,
        polylineLength: routeDetails.polyline?.length || 0,
        polylinePreview: routeDetails.polyline?.substring(0, 50) || 'N/A',
        hasGeometry: !!google.maps.geometry,
        hasEncoding: !!google.maps.geometry?.encoding,
        startLocation: routeDetails.startLocation,
        endLocation: routeDetails.endLocation
      });
      
      // Try to decode polyline first
      if (routeDetails.polyline && google.maps.geometry?.encoding) {
        try {
          // Decode the polyline from Google Directions API
          routePath = google.maps.geometry.encoding.decodePath(routeDetails.polyline);
          console.log('[Map] Decoded polyline points:', routePath.length);
          if (routePath.length > 0) {
            startPos = { lat: routePath[0].lat(), lng: routePath[0].lng() };
            endPos = { lat: routePath[routePath.length - 1].lat(), lng: routePath[routePath.length - 1].lng() };
            console.log('[Map] Using decoded polyline path with', routePath.length, 'points');
          }
        } catch (e) {
          console.error('[Map] Failed to decode polyline:', e);
        }
      } else if (routeDetails.polyline) {
        console.warn('[Map] Polyline exists but geometry library not available');
      }
      
      // Fallback: if polyline decode failed or not available, use start/end locations
      if (routePath.length === 0) {
        if (routeDetails.startLocation && routeDetails.endLocation) {
          startPos = routeDetails.startLocation;
          endPos = routeDetails.endLocation;
          routePath = [
            new google.maps.LatLng(startPos.lat, startPos.lng),
            new google.maps.LatLng(endPos.lat, endPos.lng)
          ];
          console.log('[Map] Using start/end locations as fallback (straight line)');
        } else {
          // Final fallback: use coordinates from window state or extract from route names
          const fromState: any = (window as any).__fromCoords || null;
          const toState: any = (window as any).__toCoords || null;
          const coords = (fromState && toState)
            ? {
                start: [fromState.lat, fromState.lng] as [number, number],
                end: [toState.lat, toState.lng] as [number, number],
                center: [
                  (fromState.lat + toState.lat) / 2,
                  (fromState.lng + toState.lng) / 2
                ] as [number, number]
              }
            : extractCoordinatesFromRoute(routeDetails.from, routeDetails.to);
          startPos = { lat: coords.start[0], lng: coords.start[1] };
          endPos = { lat: coords.end[0], lng: coords.end[1] };
          routePath = [
            new google.maps.LatLng(coords.start[0], coords.start[1]),
            new google.maps.LatLng(coords.end[0], coords.end[1])
          ];
          console.log('[Map] Using extracted coordinates as final fallback');
        }
      }

      // Ensure we have valid positions
      if (!startPos || !endPos) {
        console.error('[Map] Failed to determine start/end positions');
        return;
      }

      const center = routePath.length > 0 
        ? { lat: routePath[Math.floor(routePath.length / 2)].lat(), lng: routePath[Math.floor(routePath.length / 2)].lng() }
        : { lat: (startPos.lat + endPos.lat) / 2, lng: (startPos.lng + endPos.lng) / 2 };

      const map = new google.maps.Map(mapRef.current, {
        center,
        zoom: 11,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false
      });

      // Add start marker
      new google.maps.Marker({ 
        position: startPos, 
        map, 
        title: `Start: ${routeDetails.from}`,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#11d452',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2
        }
      });

      // Add end marker
      new google.maps.Marker({ 
        position: endPos, 
        map, 
        title: `End: ${routeDetails.to}`,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#ef4444',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2
        }
      });

      // Draw the route polyline
      const polyline = new google.maps.Polyline({ 
        path: routePath, 
        geodesic: true, 
        strokeColor: '#11d452', 
        strokeOpacity: 0.9, 
        strokeWeight: 4 
      });
      polyline.setMap(map);

      // Fit bounds to show entire route
      const bounds = new google.maps.LatLngBounds();
      routePath.forEach(p => bounds.extend(p));
      if (routePath.length > 0) {
        map.fitBounds(bounds, { padding: 40 });
      } else {
        bounds.extend(startPos);
        bounds.extend(endPos);
        map.fitBounds(bounds, { padding: 40 });
      }

      mapInstance.current = map;
    };
    init();
    return () => { mapInstance.current = null; };
  }, [routeDetails]);

  // Helper function to extract coordinates based on location names
  const extractCoordinatesFromRoute = (from: string, to: string) => {
    // Chennai area coordinates - more accurate
    if (from.toLowerCase().includes('chengalpattu') && to.toLowerCase().includes('anna university')) {
      return {
        start: [12.6975, 79.9756] as [number, number], // Chengalpattu (more accurate)
        end: [12.9887, 80.2336] as [number, number],   // Anna University (more accurate)
        center: [12.8431, 80.1046] as [number, number] // Center point
      };
    }
    
    // Chennai city coordinates
    if (from.toLowerCase().includes('chennai') || to.toLowerCase().includes('chennai')) {
      return {
        start: [13.0827, 80.2707] as [number, number], // Chennai center
        end: [12.9887, 80.2336] as [number, number],   // Anna University
        center: [13.0357, 80.2522] as [number, number] // Center point
      };
    }
    
    // Mumbai coordinates
    if (from.toLowerCase().includes('mumbai') || to.toLowerCase().includes('mumbai')) {
      return {
        start: [19.0760, 72.8777] as [number, number], // Mumbai center
        end: [19.0596, 72.8295] as [number, number],   // Mumbai airport
        center: [19.0678, 85.3536] as [number, number] // Center point
      };
    }
    
    // Bangalore coordinates
    if (from.toLowerCase().includes('bangalore') || to.toLowerCase().includes('bangalore')) {
      return {
        start: [12.9716, 77.5946] as [number, number], // Bangalore center
        end: [12.9498, 77.5841] as [number, number],   // Bangalore airport
        center: [12.9607, 77.5894] as [number, number] // Center point
      };
    }
    
    // Default to Delhi area
    return {
      start: [28.6139, 77.2090] as [number, number], // Delhi center
      end: [28.5562, 77.1000] as [number, number],   // Delhi airport
      center: [28.5851, 77.1545] as [number, number] // Center point
    };
  };


  const handleStartNavigation = () => {
    // In real app, this would start GPS navigation
    console.log('Starting navigation...');
    alert('Navigation started! (This would integrate with GPS in a real app)');
  };

  const handleBookmark = () => {
    // In real app, this would save the route
    console.log('Bookmarking route...');
    alert('Route bookmarked!');
  };

  // Get user ID (same as dashboard)
  const getUserId = () => {
    let userId = localStorage.getItem('ecoroute_user_id');
    if (!userId) {
      userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('ecoroute_user_id', userId);
    }
    return userId;
  };

  // Normalize transport mode for accurate storage
  const normalizeTransportMode = (mode: string): string => {
    const modeMap: { [key: string]: string } = {
      'walking': 'walking',
      'cycling': 'cycling',
      'bike': 'bike',
      'car': 'car',
      'bus': 'bus',
      'metro': 'metro',
      'train': 'metro', // Map train to metro for consistency (legacy support)
      'auto': 'auto',
      'auto_rickshaw': 'auto',
      'two_wheeler': 'bike',
      'four_wheeler': 'car'
    };
    return modeMap[mode.toLowerCase()] || mode.toLowerCase();
  };

  // Save route to travel history
  const handleSaveRoute = async () => {
    if (!routeDetails || !routeInfo) return;

    try {
      setSaving(true);
      const userId = getUserId();

      // Parse distance and duration
      const distanceMatch = routeDetails.distance.match(/([\d.]+)/);
      const distanceKm = distanceMatch ? parseFloat(distanceMatch[1]) : 0;

      // Parse duration (handle formats like "1hr 20min", "45 min", etc.)
      let durationMinutes = 0;
      const durationStr = routeDetails.duration.toLowerCase();
      const hourMatch = durationStr.match(/(\d+)\s*hr/);
      const minMatch = durationStr.match(/(\d+)\s*min/);
      if (hourMatch) durationMinutes += parseInt(hourMatch[1]) * 60;
      if (minMatch) durationMinutes += parseInt(minMatch[1]);

      // Parse CO2 emissions (handle formats like "4580g", "4.5 kg", "Enter vehicle details", etc.)
      let co2Grams = 0;
      if (routeDetails.co2Emissions && routeDetails.co2Emissions !== 'Enter vehicle details' && routeDetails.co2Emissions !== 'N/A') {
        const co2Match = routeDetails.co2Emissions.match(/([\d.]+)/);
        if (co2Match) {
          co2Grams = parseFloat(co2Match[1]) * (routeDetails.co2Emissions.includes('kg') ? 1000 : 1);
        }
      }

      // Get cost from route details (backend returns costValue)
      let costRupees: number | undefined = undefined;
      if (routeDetails.costValue !== undefined) {
        costRupees = routeDetails.costValue;
      } else if (routeDetails.cost) {
        // Parse cost string like "₹124" or "124"
        const costMatch = routeDetails.cost.match(/₹?([\d.]+)/);
        if (costMatch) {
          costRupees = parseFloat(costMatch[1]);
        }
      }

      const { error } = await supabase
        .from('travel_history')
        .insert({
          user_id: userId,
          from_location: routeInfo.from,
          to_location: routeInfo.to,
          from_lat: routeInfo.fromLat || routeDetails.startLocation?.lat || 0,
          from_lng: routeInfo.fromLng || routeDetails.startLocation?.lng || 0,
          to_lat: routeInfo.toLat || routeDetails.endLocation?.lat || 0,
          to_lng: routeInfo.toLng || routeDetails.endLocation?.lng || 0,
          transport_mode: normalizeTransportMode(routeDetails.transportMode),
          distance_km: distanceKm,
          duration_minutes: durationMinutes,
          co2_emissions_g: co2Grams,
          cost_rupees: costRupees,
          vehicle_info: vehicleSpecs ? {
            brand: vehicleSpecs.brand,
            model: vehicleSpecs.model,
            fuelType: vehicleSpecs.fuelType,
            mileage: vehicleSpecs.mileage
          } : null
        });

      if (error) {
        console.error('Error saving route:', error);
        alert('Failed to save route. Please try again.');
        return;
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to save route. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleShare = () => {
    // In real app, this would share the route
    console.log('Sharing route...');
    alert('Route shared!');
  };

  const handleZoomIn = () => {
    if (mapInstance.current) {
      const currentZoom = mapInstance.current.getZoom() || 11;
      mapInstance.current.setZoom(currentZoom + 1);
    }
  };

  const handleZoomOut = () => {
    if (mapInstance.current) {
      const currentZoom = mapInstance.current.getZoom() || 11;
      mapInstance.current.setZoom(currentZoom - 1);
    }
  };

  const handleMyLocation = () => {
    if (mapInstance.current && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        const { latitude, longitude } = position.coords;
        if (mapInstance.current) {
          mapInstance.current.setCenter({ lat: latitude, lng: longitude });
          mapInstance.current.setZoom(15);
        }
      });
    }
  };

  if (loading) {
    return (
      <div className="relative flex flex-col min-h-screen">
        <div className="flex items-center justify-center flex-1">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading route details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!routeDetails) {
    return (
      <div className="relative flex flex-col min-h-screen">
        <div className="flex items-center justify-center flex-1">
          <div className="text-center">
            <p className="text-red-600 mb-4">Failed to load route details</p>
            <button 
              onClick={() => {
                // Navigate back to route options with route state preserved
                if (routeInfo) {
                  navigate('/route-options', {
                    state: {
                      from: routeInfo.from,
                      to: routeInfo.to,
                      fromLat: routeInfo.fromLat,
                      fromLng: routeInfo.fromLng,
                      toLat: routeInfo.toLat,
                      toLng: routeInfo.toLng
                    }
                  });
                } else {
                  // Fallback: try to get from URL params or location state
                  const urlParams = new URLSearchParams(window.location.search);
                  const from = urlParams.get('from') || location.state?.from;
                  const to = urlParams.get('to') || location.state?.to;
                  navigate('/route-options', {
                    state: {
                      from: from || '',
                      to: to || '',
                      fromLat: urlParams.get('fromLat') ? parseFloat(urlParams.get('fromLat')!) : location.state?.fromLat,
                      fromLng: urlParams.get('fromLng') ? parseFloat(urlParams.get('fromLng')!) : location.state?.fromLng,
                      toLat: urlParams.get('toLat') ? parseFloat(urlParams.get('toLat')!) : location.state?.toLat,
                      toLng: urlParams.get('toLng') ? parseFloat(urlParams.get('toLng')!) : location.state?.toLng
                    }
                  });
                }
              }}
              className="text-primary hover:text-primary/80 underline"
            >
              ← Back to Route Options
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col min-h-screen">
      {/* Header */}
      <div className="flex items-center bg-background-light dark:bg-background-dark p-4 pb-2 justify-between sticky top-0 z-10 border-b border-gray-200 dark:border-gray-800">
        <button 
          onClick={() => {
            // Navigate back to route options with route state preserved
            if (routeInfo) {
              navigate('/route-options', {
                state: {
                  from: routeInfo.from,
                  to: routeInfo.to,
                  fromLat: routeInfo.fromLat,
                  fromLng: routeInfo.fromLng,
                  toLat: routeInfo.toLat,
                  toLng: routeInfo.toLng
                }
              });
            } else {
              // Fallback: try to get from URL params or location state
              const urlParams = new URLSearchParams(window.location.search);
              const from = urlParams.get('from') || location.state?.from;
              const to = urlParams.get('to') || location.state?.to;
              navigate('/route-options', {
                state: {
                  from: from || '',
                  to: to || '',
                  fromLat: urlParams.get('fromLat') ? parseFloat(urlParams.get('fromLat')!) : location.state?.fromLat,
                  fromLng: urlParams.get('fromLng') ? parseFloat(urlParams.get('fromLng')!) : location.state?.fromLng,
                  toLat: urlParams.get('toLat') ? parseFloat(urlParams.get('toLat')!) : location.state?.toLat,
                  toLng: urlParams.get('toLng') ? parseFloat(urlParams.get('toLng')!) : location.state?.toLng
                }
              });
            }
          }}
          className="text-gray-800 dark:text-white flex size-12 shrink-0 items-center hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
        >
          <span className="material-symbols-outlined text-2xl">arrow_back</span>
        </button>
        <h2 className="text-gray-900 dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] flex-1 text-center">
          {routeDetails ? `${routeDetails.from} to ${routeDetails.to}` : 'Route Details'}
        </h2>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <button 
            onClick={handleSaveRoute}
            disabled={saving || saved || !routeDetails}
            className="flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 bg-primary text-white gap-2 text-base font-bold leading-normal tracking-[0.015em] min-w-0 px-4 disabled:opacity-50 disabled:cursor-not-allowed"
            title={saved ? 'Route saved!' : 'Save to travel history'}
          >
            {saving ? (
              <>
                <span className="material-symbols-outlined text-2xl animate-spin">sync</span>
                <span>Saving...</span>
              </>
            ) : saved ? (
              <>
                <span className="material-symbols-outlined text-2xl">check_circle</span>
                <span>Saved!</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-2xl">bookmark</span>
                <span>Save Route</span>
              </>
            )}
          </button>
          <button 
            onClick={handleShare}
            className="flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 bg-transparent text-gray-800 dark:text-white gap-2 text-base font-bold leading-normal tracking-[0.015em] min-w-0 p-0"
          >
            <span className="material-symbols-outlined text-2xl">share</span>
          </button>
        </div>
      </div>

      {/* Map */}
      <div className="@container flex flex-col flex-1">
        <div className="flex flex-1 flex-col @[480px]:px-4">
          <div className="bg-cover bg-center flex flex-1 flex-col justify-between px-4 pb-0 pt-5 @[480px]:rounded-xl @[480px]:px-8 @[480px]:pt-8">
            <div ref={mapRef} className="w-full rounded-xl" style={{ minHeight: 'calc(100vh - 180px)' }}></div>
            
            {/* Map Controls */}
            <div className="flex flex-col items-end gap-3">
              <div className="flex flex-col gap-0.5">
                <button 
                  onClick={handleZoomIn}
                  className="flex size-10 items-center justify-center rounded-t-lg bg-background-light dark:bg-gray-800 shadow-[0_2px_4px_rgba(0,0,0,0.1)]"
                >
                  <span className="material-symbols-outlined text-gray-900 dark:text-white">add</span>
                </button>
                <button 
                  onClick={handleZoomOut}
                  className="flex size-10 items-center justify-center rounded-b-lg bg-background-light dark:bg-gray-800 shadow-[0_2px_4px_rgba(0,0,0,0.1)]"
                >
                  <span className="material-symbols-outlined text-gray-900 dark:text-white">remove</span>
                </button>
              </div>
              <button 
                onClick={handleMyLocation}
                className="flex size-10 items-center justify-center rounded-lg bg-background-light dark:bg-gray-800 shadow-[0_2px_4px_rgba(0,0,0,0.1)]"
              >
                <span className="material-symbols-outlined text-gray-900 dark:text-white">my_location</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Sheet */}
      <div className="flex flex-col bg-background-light dark:bg-background-dark rounded-t-xl shadow-[0_-4px_12px_rgba(0,0,0,0.1)] dark:shadow-[0_-4px_12px_rgba(0,0,0,0.5)] mt-0">
        <button className="flex h-5 w-full items-center justify-center py-4">
          <div className="h-1 w-9 rounded-full bg-gray-300 dark:bg-gray-700"></div>
        </button>
        
        <div className="p-4 pt-0">
          {/* Route Information */}
          <div className="flex flex-wrap gap-4 mb-4">
            <div className="flex min-w-[158px] flex-1 flex-col gap-1 rounded-lg p-4 border border-gray-200 dark:border-gray-800">
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium leading-normal">Total Distance</p>
              <p className="text-gray-900 dark:text-white tracking-tight text-2xl font-bold leading-tight">{routeDetails?.distance || 'Loading...'}</p>
            </div>
            <div className="flex min-w-[158px] flex-1 flex-col gap-1 rounded-lg p-4 border border-gray-200 dark:border-gray-800">
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium leading-normal">Estimated Time</p>
              <p className="text-gray-900 dark:text-white tracking-tight text-2xl font-bold leading-tight">{routeDetails?.duration || 'Loading...'}</p>
            </div>
            <div className="flex min-w-full flex-1 flex-col gap-1 rounded-lg p-4 border border-primary/50 dark:border-primary/70 bg-primary/10 dark:bg-primary/20">
              <p className="text-primary font-medium leading-normal">Total Carbon Emissions</p>
              <p className="text-gray-900 dark:text-white tracking-tight text-2xl font-bold leading-tight">{routeDetails?.co2Emissions || 'Loading...'}</p>
              <p className="text-primary text-sm font-medium">{routeDetails?.savings || 'Loading...'}</p>
            </div>
          </div>

          {/* Vehicle Specifications */}
          {vehicleSpecs && (routeDetails?.transportMode === 'car' || routeDetails?.transportMode === 'bike') && (
            <div className="mb-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800/50 p-4">
              <h3 className="text-gray-900 dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] pb-3">
                Vehicle Specifications
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {vehicleSpecs.brand && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Brand</p>
                    <p className="text-sm text-gray-900 dark:text-white font-semibold">{vehicleSpecs.brand}</p>
                  </div>
                )}
                {vehicleSpecs.model && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Model</p>
                    <p className="text-sm text-gray-900 dark:text-white font-semibold">{vehicleSpecs.model}</p>
                  </div>
                )}
                {vehicleSpecs.fuelType && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Fuel Type</p>
                    <p className="text-sm text-gray-900 dark:text-white capitalize">{vehicleSpecs.fuelType}</p>
                  </div>
                )}
                {vehicleSpecs.mileage && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Mileage</p>
                    <p className="text-sm text-gray-900 dark:text-white">{vehicleSpecs.mileage} kmpl</p>
                  </div>
                )}
                {vehicleSpecs.engine && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Engine</p>
                    <p className="text-sm text-gray-900 dark:text-white">{vehicleSpecs.engine}</p>
                  </div>
                )}
                {vehicleSpecs.power && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Power</p>
                    <p className="text-sm text-gray-900 dark:text-white">{vehicleSpecs.power}</p>
                  </div>
                )}
                {vehicleSpecs.torque && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Torque</p>
                    <p className="text-sm text-gray-900 dark:text-white">{vehicleSpecs.torque}</p>
                  </div>
                )}
                {vehicleSpecs.transmission && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Transmission</p>
                    <p className="text-sm text-gray-900 dark:text-white">{vehicleSpecs.transmission}</p>
                  </div>
                )}
                {vehicleSpecs.bore && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Bore x Stroke</p>
                    <p className="text-sm text-gray-900 dark:text-white">{vehicleSpecs.bore}</p>
                  </div>
                )}
                {vehicleSpecs.emissionStandard && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Emission Standard</p>
                    <p className="text-sm text-gray-900 dark:text-white">{vehicleSpecs.emissionStandard}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Turn-by-turn Directions */}
          <h3 className="text-gray-900 dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] pb-2 pt-4">
            Turn-by-turn Directions
          </h3>
          <div className="space-y-3">
            {routeDetails?.steps.map((step) => (
              <div key={step.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800/50 cursor-pointer">
                <span className="material-symbols-outlined text-primary text-3xl">{step.icon}</span>
                <div className="flex-1">
                  <p className="text-gray-900 dark:text-white font-medium">{step.instruction}</p>
                  <p className="text-gray-500 dark:text-gray-400 text-sm">{step.distance}</p>
                </div>
                <div className={`flex items-center gap-1 text-sm ${
                  step.emissionLevel === 'high' ? 'text-yellow-600 dark:text-yellow-400' : 
                  step.emissionLevel === 'medium' ? 'text-orange-600 dark:text-orange-400' : 'text-primary'
                }`}>
                  <span className="material-symbols-outlined text-base">
                    {step.emissionLevel === 'high' ? 'warning' : 
                     step.emissionLevel === 'medium' ? 'info' : 'eco'}
                  </span>
                  <span>{step.emissionLevel === 'high' ? 'High Emissions' : 
                         step.emissionLevel === 'medium' ? 'Medium Emissions' : 'Low Emissions'}</span>
                </div>
              </div>
            )) || (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                Loading directions...
              </div>
            )}
          </div>

          {/* Carbon Emissions Chart */}
          {routeDetails?.emissionsBreakdown && routeDetails.emissionsBreakdown.length > 0 && (
            <>
              <h3 className="text-gray-900 dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] pb-2 pt-6">
                Emissions Breakdown
              </h3>
              <div className="space-y-4">
                {routeDetails.emissionsBreakdown.map((item, index) => {
                  // Skip items with 0% (like walking/cycling)
                  if (item.percentage === 0) return null;
                  
                  return (
                    <div key={index}>
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          {item.street}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {item.distance}
                        </p>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                        <div 
                          className={`h-2.5 rounded-full transition-all ${
                            item.emissionLevel === 'high' ? 'bg-red-500' : 
                            item.emissionLevel === 'medium' ? 'bg-orange-500' : 'bg-yellow-500'
                          }`} 
                          style={{ width: `${item.percentage}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {item.percentage}% of total emissions
                      </p>
                    </div>
                  );
                })}
              </div>
            </>
          )}
          
          {/* Show message for zero-emission modes */}
          {routeDetails && (routeDetails.transportMode === 'walking' || routeDetails.transportMode === 'cycling') && (
            <>
              <h3 className="text-gray-900 dark:text-white text-lg font-bold leading-tight tracking-[-0.015em] pb-2 pt-6">
                Emissions Breakdown
              </h3>
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="material-symbols-outlined text-green-600 dark:text-green-400">eco</span>
                  <p className="text-sm font-semibold text-green-800 dark:text-green-300">
                    Zero Emissions
                  </p>
                </div>
                <p className="text-sm text-green-700 dark:text-green-400">
                  {routeDetails.transportMode === 'walking' 
                    ? 'Walking produces zero carbon emissions, making it the most eco-friendly option.'
                    : 'Cycling produces zero carbon emissions and is great for your health and the environment.'}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="sticky bottom-0 bg-background-light dark:bg-background-dark p-4 border-t border-gray-200 dark:border-gray-800 mt-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={handleStartNavigation}
              className="flex-1 flex items-center justify-center gap-2 bg-primary text-white font-bold py-3 px-6 rounded-xl shadow-lg hover:bg-primary/90 transition-colors"
            >
              <span className="material-symbols-outlined">navigation</span>
              Start Navigation
            </button>
            <button 
              onClick={handleBookmark}
              className="p-3 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <span className="material-symbols-outlined">bookmark_add</span>
            </button>
            <button className="p-3 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800">
              <span className="material-symbols-outlined">more_vert</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RouteDetailsPage;

