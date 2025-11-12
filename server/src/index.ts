import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 5000;

// API keys from environment
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GOOGLE_MAPS_KEY = process.env.GOOGLE_MAPS_API_KEY || '';

// REST helper for a specific API version and model
async function generateWithREST(apiVersion: 'v1' | 'v1beta', model: string, prompt: string): Promise<string | null> {
  if (!GEMINI_API_KEY) return null;
  const url = `https://generativelanguage.googleapis.com/${apiVersion}/models/${model}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const body = {
    contents: [
      { role: 'user', parts: [{ text: prompt }] }
    ]
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const errText = await res.text();
    console.error(`REST ${apiVersion} generateContent failed for ${model}:`, res.status, res.statusText, errText.slice(0, 300));
    return null;
  }
  const raw = await res.text();
  let data: any = {};
  try { data = JSON.parse(raw); } catch {}
  const text = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text) || null;
  return typeof text === 'string' ? text : null;
}

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || '*', // Allow all origins in development, restrict in production
  credentials: true
}));
app.use(express.json());

// ================================
// HELPER FUNCTIONS
// ================================

const formatTime = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes} min`;
  } else if (minutes < 1440) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (remainingMinutes === 0) {
      return `${hours}hr`;
    } else {
      return `${hours}hr ${remainingMinutes}min`;
    }
  } else {
    const days = Math.floor(minutes / 1440);
    const remainingHours = Math.floor((minutes % 1440) / 60);
    const remainingMinutes = minutes % 60;
    let result = `${days} day`;
    if (days > 1) result += 's';
    if (remainingHours > 0) {
      result += ` ${remainingHours}hr`;
    }
    if (remainingMinutes > 0) {
      result += ` ${remainingMinutes}min`;
    }
    return result;
  }
};

const extractCityName = (location: string): string => {
  const parts = location.split(',');
  return parts[0].trim().toLowerCase();
};

const PROFILE_SPEED_KMPH: Record<string, number> = {
  'driving-car': 40,
  'driving-motorcycle': 35,
  'cycling-regular': 15,
  'foot-walking': 5,
  'transit': 25
};

const MODE_SPEED_KMPH: Record<string, number> = {
  walking: PROFILE_SPEED_KMPH['foot-walking'],
  cycling: PROFILE_SPEED_KMPH['cycling-regular'],
  bike: PROFILE_SPEED_KMPH['driving-motorcycle'],
  car: PROFILE_SPEED_KMPH['driving-car'],
  bus: PROFILE_SPEED_KMPH['transit'],
  metro: PROFILE_SPEED_KMPH['transit'],
  train: PROFILE_SPEED_KMPH['transit'],
  auto: PROFILE_SPEED_KMPH['driving-car'],
  two_wheeler: PROFILE_SPEED_KMPH['driving-motorcycle']
};

const speedFromProfile = (profile: string) => PROFILE_SPEED_KMPH[profile] || PROFILE_SPEED_KMPH['driving-car'];
const speedFromMode = (mode: string) => MODE_SPEED_KMPH[mode] || PROFILE_SPEED_KMPH['driving-car'];

// Haversine distance (km)
const haversineKm = (a: {lat:number; lng:number}, b: {lat:number; lng:number}) => {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371; // km
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

// Helper to get full Directions API response with polyline and steps
const getDirectionsResponse = async (
  from: string,
  to: string,
  profile: string = 'driving-car',
  fromCoords?: { lat: number; lng: number },
  toCoords?: { lat: number; lng: number }
): Promise<any> => {
  const geocode = async (address: string) => {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${encodeURIComponent(GOOGLE_MAPS_KEY)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data: any = await res.json();
    const loc = data?.results?.[0]?.geometry?.location;
    return loc ? { lat: loc.lat, lng: loc.lng } : null;
  };

  let origin = fromCoords;
  let destination = toCoords;

  // Geocode if coords not provided
  if (!origin) {
    const geocoded = await geocode(from);
    origin = geocoded || undefined;
  }
  if (!destination) {
    const geocoded = await geocode(to);
    destination = geocoded || undefined;
  }

  if (!origin || !destination || !GOOGLE_MAPS_KEY) return null;

  const mode = profile === 'foot-walking' ? 'walking' : 
               profile === 'cycling-regular' ? 'bicycling' : 
               profile === 'transit' ? 'transit' : 'driving';
  
  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&mode=${mode}&key=${encodeURIComponent(GOOGLE_MAPS_KEY)}`;
  
  try {
    const res = await fetch(url);
    if (res.ok) {
      const data: any = await res.json();
      console.log('[Directions] API Status:', data.status);
      if (data.status === 'OK' && data?.routes?.[0]?.legs?.[0]) {
        const polylinePoints = data.routes[0].overview_polyline?.points;
        console.log('[Directions] Polyline points received:', polylinePoints ? `${polylinePoints.substring(0, 50)}... (${polylinePoints.length} chars)` : 'MISSING');
        return data;
      } else {
        console.warn('[Directions] API returned status:', data.status, 'or no routes/legs');
        if (data.error_message) {
          console.warn('[Directions] Error message:', data.error_message);
        }
      }
    } else {
      console.warn('[Directions] HTTP error:', res.status, res.statusText);
    }
  } catch (e) {
    console.warn('Google Directions API call failed:', e);
  }
  return null;
};

const calculateRoute = async (
  from: string,
  to: string,
  profile: string = 'driving-car',
  fromCoords?: { lat: number; lng: number },
  toCoords?: { lat: number; lng: number },
  fallback?: { distance?: number; duration?: number }
) => {
  const speed = speedFromProfile(profile);
  const computeDuration = (distanceKm: number) => Math.round((distanceKm / speed) * 60);

  const resolveFallback = (override?: { distance?: number; duration?: number }) => {
    const source = override || fallback;
    if (source?.distance !== undefined) {
      const distance = source.distance;
      const duration = source.duration !== undefined ? source.duration : computeDuration(distance);
      return { distance, duration };
    }
    return null;
  };

  // Try Google Directions first
  const directionsData = await getDirectionsResponse(from, to, profile, fromCoords, toCoords);
  if (directionsData) {
    const leg = directionsData.routes[0].legs[0];
    if (leg?.distance?.value && leg?.duration?.value) {
      const km = (leg.distance.value as number) / 1000;
      const minutes = Math.round((leg.duration.value as number) / 60);
      return { distance: km, duration: minutes };
    }
  }

  // Fallback to haversine if Directions failed
  const geocode = async (address: string) => {
    if (!GOOGLE_MAPS_KEY) return null;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${encodeURIComponent(GOOGLE_MAPS_KEY)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data: any = await res.json();
    const loc = data?.results?.[0]?.geometry?.location;
    return loc ? { lat: loc.lat, lng: loc.lng } : null;
  };

  const o = fromCoords || await geocode(from);
  const d = toCoords || await geocode(to);
  
  if (o && d) {
    const km = haversineKm(o, d);
    const fallbackResult = resolveFallback({ distance: km });
    if (fallbackResult) {
      return fallbackResult;
    }
    return { distance: km, duration: computeDuration(km) };
  }

  const fallbackResult = resolveFallback();
  if (fallbackResult) {
    return fallbackResult;
  }

  // Final fallback to hardcoded values
  const fromCity = extractCityName(from);
  const toCity = extractCityName(to);

  if ((fromCity.includes('chengalpattu') || from.toLowerCase().includes('chengalpattu')) &&
      (toCity.includes('anna university') || to.toLowerCase().includes('anna university'))) {
    const distance = fallback?.distance ?? 41.5;
    const duration = fallback?.duration ?? computeDuration(distance);
    return { distance, duration };
  }

  const isInterCity = from.toLowerCase() !== to.toLowerCase() &&
                      !from.toLowerCase().includes(toCity) &&
                      !to.toLowerCase().includes(fromCity);
  const defaultDistance = isInterCity ? 45 : 15;
  const distance = fallback?.distance ?? defaultDistance;
  const duration = fallback?.duration ?? computeDuration(distance);
  return { distance, duration };
};

const calculateCO2Emission = (distance: number, transportMode: string, vehicleData?: any): number => {
  if (transportMode === 'walking' || transportMode === 'cycling') {
    return 0;
  }
  const emissionFactors: {[key: string]: number} = {
    'driving-car': 120,
    'driving-motorcycle': 80,
    'transit': 50,
    'bus': 50,
    'metro': 40,
    'train': 35,
    'auto': 60
  };
  if (vehicleData?.vehicleInputs) {
    const fuelType = vehicleData.vehicleInputs.fuelType || 'petrol';
    // Parse mileage safely - handle string, number, or invalid values
    let kmpl = 15; // default fallback
    if (vehicleData.vehicleInputs.mileage) {
      const parsedMileage = parseFloat(String(vehicleData.vehicleInputs.mileage));
      if (!isNaN(parsedMileage) && parsedMileage > 0) {
        kmpl = parsedMileage;
      }
    }
    const co2PerLiter: {[key: string]: number} = {
      petrol: 2300,
      diesel: 2700,
      electric: 0,
      hybrid: 2300
    };
    if (fuelType === 'electric') {
      return 0;
    }
    // Prevent division by zero and ensure valid calculation
    if (kmpl <= 0 || isNaN(kmpl) || distance <= 0 || isNaN(distance)) {
      // Fallback to default emission factor if calculation is invalid
      const modeMap: {[key: string]: string} = {
        'car': 'driving-car',
        'bike': 'driving-motorcycle',
        'two_wheeler': 'driving-motorcycle'
      };
      const factorKey = modeMap[transportMode] || 'driving-car';
      const emissionFactors: {[key: string]: number} = {
        'driving-car': 120,
        'driving-motorcycle': 80
      };
      const factor = emissionFactors[factorKey] || 120;
      return Math.round(distance * factor);
    }
    const litersUsed = distance / kmpl;
    const co2PerLiterValue = co2PerLiter[fuelType] || 2300;
    const co2 = litersUsed * co2PerLiterValue;
    // Ensure result is valid number
    if (isNaN(co2) || !isFinite(co2)) {
      return 0;
    }
    return Math.round(co2);
  }
  // Map transport modes to emission factor keys
  const modeMap: {[key: string]: string} = {
    'car': 'driving-car',
    'bike': 'driving-motorcycle',
    'two_wheeler': 'driving-motorcycle',
    'bus': 'bus',
    'metro': 'metro',
    'train': 'train',
    'auto': 'auto'
  };
  
  const factorKey = modeMap[transportMode] || transportMode;
  const factor = emissionFactors[factorKey] || 100;
  return Math.round(distance * factor);
};

// Function to get fuel prices using Gemini AI based on location
const getFuelPricesFromGemini = async (location: string, fuelType: string, distance: number): Promise<{ petrol: number; diesel: number; electric: number; hybrid?: number } | null> => {
  if (!GEMINI_API_KEY) {
    console.warn('[Cost] Gemini API key not available, using default prices');
    return null;
  }

  try {
    const prompt = `You are a fuel price lookup assistant. Based on the location "${location}" in India, provide the CURRENT (as of today) fuel prices in Indian Rupees (₹).

Analyze the location to determine the city/state and fetch current market fuel prices for that specific location. If the location contains multiple cities, use the primary city mentioned.

Provide current prices for:
1. Petrol - price per liter (₹/L)
2. Diesel - price per liter (₹/L)  
3. Electric - charging cost per kWh (₹/kWh)
4. Hybrid - same as petrol price per liter (₹/L)

Important:
- Extract the city/state name from the location string
- Use CURRENT market rates for that specific location (check recent fuel price data)
- Electric charging: typical range 7-12 ₹/kWh in India
- Petrol prices vary by city: typically 95-115 ₹/L across India
- Diesel prices: typically 85-100 ₹/L across India
- If location is unclear or you can't determine the city, use average Indian prices: petrol 105, diesel 93, electric 9
- Be specific to the location - prices vary significantly by city in India

Return ONLY a valid JSON object (no markdown code blocks, no explanations, no additional text):
{
  "petrol": <number>,
  "diesel": <number>,
  "electric": <number>,
  "hybrid": <number>
}

Example for Mumbai: {"petrol": 106, "diesel": 94, "electric": 9, "hybrid": 106}
Example for Delhi: {"petrol": 97, "diesel": 90, "electric": 8, "hybrid": 97}`;

    // Try multiple Gemini models
    const models = [
      { api: 'v1beta' as const, model: 'gemini-2.0-flash-exp' },
      { api: 'v1' as const, model: 'gemini-2.5-flash' },
      { api: 'v1' as const, model: 'gemini-1.5-flash' },
      { api: 'v1' as const, model: 'gemini-pro' }
    ];

    for (const { api, model } of models) {
      try {
        const response = await generateWithREST(api, model, prompt);
        if (response) {
          // Extract JSON from response (handle markdown code blocks)
          let jsonStr = response.trim();
          
          // Remove markdown code blocks if present
          jsonStr = jsonStr.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          
          // Try to extract JSON object
          const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            jsonStr = jsonMatch[0];
          }
          
          const prices = JSON.parse(jsonStr);
          
          // Validate prices
          if (prices.petrol && prices.diesel && prices.electric) {
            console.log(`[Cost] Fetched fuel prices from Gemini (${model}):`, prices);
            return {
              petrol: parseFloat(prices.petrol) || 101,
              diesel: parseFloat(prices.diesel) || 92,
              electric: parseFloat(prices.electric) || 8.5,
              hybrid: parseFloat(prices.hybrid) || parseFloat(prices.petrol) || 101
            };
          }
        }
      } catch (error) {
        console.warn(`[Cost] Failed to get prices from ${model}:`, error);
        continue;
      }
    }
    
    console.warn('[Cost] All Gemini models failed, using default prices');
    return null;
  } catch (error) {
    console.error('[Cost] Error fetching fuel prices from Gemini:', error);
    return null;
  }
};

const calculateCost = async (distance: number, transportMode: string, vehicleData?: any, from?: string, to?: string): Promise<number> => {
  if (transportMode === 'walking' || transportMode === 'cycling') {
    return 0;
  }
  if (transportMode === 'bus') {
    const isMetroCity = from?.toLowerCase().includes('delhi') ||
                        from?.toLowerCase().includes('mumbai') ||
                        from?.toLowerCase().includes('bangalore') ||
                        from?.toLowerCase().includes('chennai') ||
                        to?.toLowerCase().includes('delhi') ||
                        to?.toLowerCase().includes('mumbai') ||
                        to?.toLowerCase().includes('bangalore') ||
                        to?.toLowerCase().includes('chennai');
    const factor = isMetroCity ? 3 : 2;
    return Math.round(distance * factor);
  }
  if (transportMode === 'metro' || transportMode === 'train') {
    const isMetroCity = from?.toLowerCase().includes('delhi') ||
                        from?.toLowerCase().includes('mumbai') ||
                        from?.toLowerCase().includes('bangalore') ||
                        from?.toLowerCase().includes('chennai');
    if (isMetroCity) {
      const baseFare = transportMode === 'train' ? 15 : 10;
      const distanceFare = distance * (transportMode === 'train' ? 1.5 : 2);
      return Math.round(baseFare + distanceFare);
    } else {
      return Math.round(distance * (transportMode === 'train' ? 1.5 : 2));
    }
  }
  if (transportMode === 'auto') {
    return Math.round(distance * 8);
  }
  if (transportMode === 'car' || transportMode === 'bike' || transportMode === 'two_wheeler') {
    if (vehicleData?.vehicleInputs) {
      const fuelType = vehicleData.vehicleInputs.fuelType || 'petrol';
      const engineSize = vehicleData.vehicleInputs.engineSize || 1200;
      const mileage = vehicleData.vehicleInputs.mileage;
      let kmpl = 15;
      if (mileage) {
        const parsedMileage = parseFloat(String(mileage));
        if (!isNaN(parsedMileage) && parsedMileage > 0) {
          kmpl = parsedMileage;
        }
      } else {
        if (fuelType === 'diesel') {
          kmpl = engineSize < 1200 ? 20 : engineSize < 1500 ? 18 : 16;
        } else if (fuelType === 'petrol') {
          kmpl = engineSize < 1200 ? 18 : engineSize < 1500 ? 16 : 14;
        } else if (fuelType === 'electric') {
          kmpl = 100; // km per kWh for electric vehicles
        } else if (fuelType === 'hybrid') {
          kmpl = engineSize < 1200 ? 22 : engineSize < 1500 ? 20 : 18;
        }
      }

      // Validate inputs before calculation
      if (kmpl <= 0 || isNaN(kmpl) || distance <= 0 || isNaN(distance)) {
        return 0;
      }

      // Get location for fuel price lookup
      const locationForPricing = from || to || 'India';
      
      // Fetch current fuel prices using Gemini
      let fuelPrices = await getFuelPricesFromGemini(locationForPricing, fuelType, distance);
      
      // Fallback to default prices if Gemini fails
      if (!fuelPrices) {
        const pickCity = (s?: string) => (s || '').toLowerCase();
        const city = pickCity(from) || pickCity(to) || '';
        const cityPricing: Record<string, { petrol: number; diesel: number; electric: number; hybrid?: number }> = {
          'mumbai':   { petrol: 106, diesel: 94,  electric: 9 },
          'delhi':    { petrol: 97,  diesel: 90,  electric: 8 },
          'bangalore':{ petrol: 102, diesel: 88,  electric: 9.5 },
          'bengaluru':{ petrol: 102, diesel: 88,  electric: 9.5 },
          'chennai':  { petrol: 102, diesel: 94,  electric: 9 },
          'hyderabad':{ petrol: 111, diesel: 99,  electric: 9.5 },
          'kolkata':  { petrol: 106, diesel: 93,  electric: 8.5 },
          'pune':     { petrol: 105, diesel: 93,  electric: 9 }
        };
        const cityKey = Object.keys(cityPricing).find(k => city.includes(k));
        fuelPrices = cityKey ? cityPricing[cityKey] : { petrol: 101, diesel: 92, electric: 8.5, hybrid: 101 };
      }

      // Calculate fuel cost based on fuel type
      let fuelCostPerUnit: number;
      if (fuelType === 'diesel') {
        fuelCostPerUnit = fuelPrices.diesel;
      } else if (fuelType === 'petrol') {
        fuelCostPerUnit = fuelPrices.petrol;
      } else if (fuelType === 'hybrid') {
        fuelCostPerUnit = fuelPrices.hybrid || fuelPrices.petrol;
      } else if (fuelType === 'electric') {
        // For electric: kmpl is actually km per kWh, cost is per kWh
        fuelCostPerUnit = fuelPrices.electric;
      } else {
        fuelCostPerUnit = fuelPrices.petrol;
      }

      // Validate fuel cost per unit
      if (isNaN(fuelCostPerUnit) || !isFinite(fuelCostPerUnit) || fuelCostPerUnit <= 0) {
        fuelCostPerUnit = fuelPrices.petrol || 101;
      }

      // Calculate fuel cost
      // For electric: (distance / kmpl) gives kWh used, multiply by cost per kWh
      // For others: (distance / kmpl) gives liters used, multiply by cost per liter
      const fuelCost = (distance / kmpl) * fuelCostPerUnit;
      const maintenanceCost = distance * 0.5;
      const totalCost = fuelCost + maintenanceCost;
      
      // Ensure result is valid
      if (isNaN(totalCost) || !isFinite(totalCost)) {
        return 0;
      }
      
      return Math.round(totalCost);
    } else {
      return 0;
    }
  }
  return Math.round(distance * 10);
};

// ================================
// API ENDPOINTS
// ================================

app.get('/api/health', (req: Request, res: Response) => {
  return res.json({
    status: 'OK',
    message: 'Eco-Route API Server is running!',
    timestamp: new Date().toISOString()
  });
});

app.post('/api/routes/options', async (req: Request, res: Response) => {
  try {
    const { from, to, vehicleInfo, fromCoords, toCoords } = req.body;
    if (!from || !to) {
      return res.status(400).json({ success: false, error: 'From and To locations are required' });
    }
    const baseRoute = await calculateRoute(from, to, 'driving-car', fromCoords, toCoords);
    const transportModes = [
      { id: 'walking', name: 'Walking', icon: 'directions_walk', profile: 'foot-walking' },
      { id: 'cycling', name: 'Bicycle', icon: 'directions_bike', profile: 'cycling-regular' },
      { id: 'bike', name: 'Bike', icon: 'two_wheeler', profile: 'driving-motorcycle' },
      { id: 'car', name: 'Car', icon: 'directions_car', profile: 'driving-car' },
      { id: 'bus', name: 'Bus', icon: 'directions_bus', profile: 'transit' },
      { id: 'metro', name: 'Metro', icon: 'train', profile: 'transit' }
    ];

    const routeOptions = await Promise.all(
      transportModes.map(async (mode) => {
        const routeData = mode.id === 'car' && baseRoute
          ? baseRoute
          : await calculateRoute(
              from,
              to,
              mode.profile,
              fromCoords,
              toCoords,
              baseRoute && mode.id !== 'car' ? { distance: baseRoute.distance } : undefined
            );
        let { distance, duration } = routeData;
        if (baseRoute && mode.id !== 'car') {
          distance = baseRoute.distance;
          const speed = speedFromProfile(mode.profile);
          duration = Math.round((distance / speed) * 60);
        }
        let requiresVehicleDetails = false;
        let co2 = 0;
        let cost = 0;
        let co2Display = '';
        let costDisplay = '';
        if (mode.id === 'car' || mode.id === 'bike') {
          if (vehicleInfo && vehicleInfo[mode.id]) {
            const vehicleData = { vehicleInputs: vehicleInfo[mode.id] };
            co2 = calculateCO2Emission(distance, mode.id, vehicleData);
            cost = await calculateCost(distance, mode.id, vehicleData, from, to);
            // Validate co2 and cost are valid numbers before displaying
            if (isNaN(co2) || !isFinite(co2)) {
              co2 = 0;
              co2Display = '0g';
            } else {
              co2Display = `${co2}g`;
            }
            if (isNaN(cost) || !isFinite(cost)) {
              cost = 0;
              costDisplay = '₹0';
            } else {
              costDisplay = `₹${cost}`;
            }
            requiresVehicleDetails = false;
          } else {
            co2Display = 'Enter vehicle details';
            costDisplay = 'Enter vehicle details';
            requiresVehicleDetails = true;
          }
        } else {
          co2 = calculateCO2Emission(distance, mode.id);
          cost = await calculateCost(distance, mode.id, null, from, to);
          // Validate co2 and cost are valid numbers before displaying
          if (isNaN(co2) || !isFinite(co2)) {
            co2 = 0;
            co2Display = '0g';
          } else {
            co2Display = `${co2}g`;
          }
          if (isNaN(cost) || !isFinite(cost)) {
            cost = 0;
            costDisplay = '₹0';
          } else {
            costDisplay = `₹${cost}`;
          }
        }
        return {
          id: mode.id,
          name: mode.name,
          icon: mode.icon,
          distance: `${distance.toFixed(1)} km`,
          time: formatTime(duration),
          co2: co2Display,
          cost: costDisplay,
          co2Value: co2,
          costValue: cost,
          requiresVehicleDetails
        };
      })
    );

    return res.json({ success: true, from, to, options: routeOptions });
  } catch (error) {
    console.error('Error fetching route options:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch route options' });
  }
});

app.post('/api/routes/details', async (req: Request, res: Response) => {
  try {
    const { from, to, transportMode, vehicleData, fromCoords, toCoords } = req.body;
    console.log('[RouteDetails] Received request:', { from, to, transportMode, hasVehicleData: !!vehicleData, vehicleData });
    if (!from || !to || !transportMode) {
      return res.status(400).json({ success: false, error: 'From, To, and Transport Mode are required' });
    }
    const profileMap: {[key: string]: string} = {
      walking: 'foot-walking',
      cycling: 'cycling-regular',
      car: 'driving-car',
      bike: 'driving-motorcycle',
      bus: 'transit',
      train: 'transit',
      metro: 'transit',
      auto: 'driving-car'
    };
    const profile = profileMap[transportMode] || 'driving-car';

    let baseRouteFallback: { distance: number; duration: number } | null = null;
    try {
      const baseRoute = await calculateRoute(from, to, 'driving-car', fromCoords, toCoords);
      if (baseRoute) {
        baseRouteFallback = baseRoute;
      }
    } catch (e) {
      console.warn('[RouteDetails] Failed to compute driving fallback route:', e);
    }

    // Get full Directions API response with polyline and steps
    const modeDirectionsData = await getDirectionsResponse(from, to, profile, fromCoords, toCoords);
    const drivingDirectionsData = transportMode === 'car'
      ? modeDirectionsData
      : await getDirectionsResponse(from, to, 'driving-car', fromCoords, toCoords);
    const preferredDirections = transportMode === 'car'
      ? modeDirectionsData
      : drivingDirectionsData || modeDirectionsData;

    let distance = 0;
    let duration = 0;
    let polyline = '';
    let steps: any[] = [];
    let startLocation: { lat: number; lng: number } | null = null;
    let endLocation: { lat: number; lng: number } | null = null;

    const buildStepsFromLeg = (leg: any) => {
      if (!leg?.steps || !Array.isArray(leg.steps)) return null;
      let cumulativeDistance = 0;
      return leg.steps.map((step: any, idx: number) => {
        cumulativeDistance += (step.distance?.value || 0) / 1000;
        const instruction = (step.html_instructions || step.instructions || 'Continue')
          .replace(/<[^>]*>/g, '')
          .replace(/&nbsp;/g, ' ')
          .trim();
        let icon = 'navigation';
        const maneuver = (step.maneuver || '').toLowerCase();
        if (maneuver.includes('turn-left')) icon = 'turn_left';
        else if (maneuver.includes('turn-right')) icon = 'turn_right';
        else if (maneuver.includes('straight') || maneuver.includes('continue')) icon = 'straight';
        else if (maneuver.includes('uturn')) icon = 'u_turn_right';
        else if (maneuver.includes('merge')) icon = 'merge';
        else if (maneuver.includes('ramp')) icon = 'ramp_right';
        else if (idx === 0) icon = 'start';
        else if (idx === leg.steps.length - 1) icon = 'flag';
        return {
          id: `step-${idx}`,
          instruction: instruction || 'Continue',
          distance: `${cumulativeDistance.toFixed(1)} km`,
          icon,
          emissionLevel: 'low'
        };
      });
    };

    if (preferredDirections && preferredDirections.routes?.[0]?.legs?.[0]) {
      const leg = preferredDirections.routes[0].legs[0];
      const legDistance = (leg.distance?.value || 0) / 1000;
      const baseDistance = baseRouteFallback?.distance ?? legDistance;
      distance = baseDistance;
      if (transportMode === 'car' || !baseRouteFallback) {
        duration = Math.round((leg.duration?.value || 0) / 60);
      } else {
        duration = Math.round((baseDistance / speedFromMode(transportMode)) * 60);
      }
      polyline = preferredDirections.routes[0].overview_polyline?.points || '';
      startLocation = leg.start_location ? { lat: leg.start_location.lat, lng: leg.start_location.lng } : null;
      endLocation = leg.end_location ? { lat: leg.end_location.lat, lng: leg.end_location.lng } : null;
      
      // Debug logging
      console.log('[RouteDetails] Polyline received:', polyline ? `${polyline.substring(0, 50)}...` : 'EMPTY');
      console.log('[RouteDetails] Start location:', startLocation);
      console.log('[RouteDetails] End location:', endLocation);
      
      const generatedSteps = buildStepsFromLeg(leg);
      if (generatedSteps) {
        steps = generatedSteps;
      }
    } else {
      // Fallback: use calculateRoute for distance/duration, create basic steps
      const routeData = await calculateRoute(
        from,
        to,
        profile,
        fromCoords,
        toCoords,
        baseRouteFallback || undefined
      );
      distance = routeData.distance;
      duration = routeData.duration;
      if (drivingDirectionsData && drivingDirectionsData.routes?.[0]?.legs?.[0]) {
        const leg = drivingDirectionsData.routes[0].legs[0];
        polyline = drivingDirectionsData.routes[0].overview_polyline?.points || '';
        startLocation = leg.start_location ? { lat: leg.start_location.lat, lng: leg.start_location.lng } : null;
        endLocation = leg.end_location ? { lat: leg.end_location.lat, lng: leg.end_location.lng } : null;
        const generatedSteps = buildStepsFromLeg(leg);
        if (generatedSteps) {
          steps = generatedSteps;
        }
      }
      if (steps.length === 0) {
        steps = [
          { instruction: `Start from ${from}`, distance: '0 km', icon: 'start', emissionLevel: 'low', id: 'step-0' },
          { instruction: `Head towards ${to}`, distance: `${(distance * 0.3).toFixed(1)} km`, icon: 'navigation', emissionLevel: 'low', id: 'step-1' },
          { instruction: `Continue on main route`, distance: `${(distance * 0.5).toFixed(1)} km`, icon: 'straight', emissionLevel: 'low', id: 'step-2' },
          { instruction: `Arrive at ${to}`, distance: `${distance.toFixed(1)} km`, icon: 'flag', emissionLevel: 'low', id: 'step-3' }
        ];
      }
    }

    let requiresVehicleDetails = false;
    let co2 = 0;
    let cost = 0;
    let savings = 'N/A';
    if (transportMode === 'car' || transportMode === 'bike' || transportMode === 'two_wheeler') {
      console.log('[RouteDetails] Vehicle mode detected:', transportMode, 'vehicleData:', vehicleData);
      if (vehicleData?.vehicleInputs) {
        console.log('[RouteDetails] Using vehicle data for CO2/cost calculation:', vehicleData.vehicleInputs);
        co2 = calculateCO2Emission(distance, transportMode, vehicleData);
        cost = await calculateCost(distance, transportMode, vehicleData, from, to);
        const avgCO2 = transportMode === 'car' ? distance * 120 : distance * 80;
        const savingsPercent = Math.round(((avgCO2 - co2) / avgCO2) * 100);
        savings = savingsPercent > 0 ? `${savingsPercent}% vs average` : 'No savings';
        console.log('[RouteDetails] Calculated CO2:', co2, 'Cost:', cost, 'Savings:', savings);
      } else {
        // If no vehicle data, still calculate CO2 using default emission factors
        console.log('[RouteDetails] No vehicle data provided, using default emission factors');
        co2 = calculateCO2Emission(distance, transportMode);
        cost = await calculateCost(distance, transportMode, null, from, to);
        const avgCO2 = transportMode === 'car' ? distance * 120 : distance * 80;
        const savingsPercent = Math.round(((avgCO2 - co2) / avgCO2) * 100);
        savings = savingsPercent > 0 ? `${savingsPercent}% vs average` : 'No savings';
        // Only require vehicle details if we want more accurate calculations
        // For now, we'll show the default calculation
        requiresVehicleDetails = false;
      }
    } else {
      co2 = calculateCO2Emission(distance, transportMode);
      cost = await calculateCost(distance, transportMode, null, from, to);
      if (transportMode === 'walking' || transportMode === 'cycling') {
        savings = '100% eco-friendly';
      } else {
        const carCO2 = distance * 120;
        const savingsPercent = Math.round(((carCO2 - co2) / carCO2) * 100);
        savings = savingsPercent > 0 ? `${savingsPercent}% vs car` : 'No savings';
      }
    }
    
    const emissionsBreakdown = requiresVehicleDetails ? [] : [
      { category: 'Fuel Combustion', percentage: transportMode === 'walking' || transportMode === 'cycling' ? 0 : 85, amount: `${Math.round(co2 * 0.85)}g` },
      { category: 'Vehicle Manufacturing', percentage: transportMode === 'walking' || transportMode === 'cycling' ? 0 : 10, amount: `${Math.round(co2 * 0.10)}g` },
      { category: 'Maintenance', percentage: transportMode === 'walking' || transportMode === 'cycling' ? 0 : 5, amount: `${Math.round(co2 * 0.05)}g` }
    ];
    
    return res.json({
      success: true,
      route: {
        id: transportMode,
        from,
        to,
        transportMode,
        distance: `${distance.toFixed(1)} km`,
        duration: formatTime(duration),
        co2Emissions: requiresVehicleDetails ? 'Enter vehicle details' : `${co2}g`,
        cost: requiresVehicleDetails ? 'Enter vehicle details' : `₹${cost}`,
        costValue: requiresVehicleDetails ? undefined : cost,
        savings,
        steps,
        polyline, // Encoded polyline from Google Directions
        startLocation,
        endLocation,
        emissionsBreakdown: emissionsBreakdown.map((item) => ({ 
          category: item.category, 
          street: item.category, // Keep for backward compatibility
          distance: item.amount, 
          amount: item.amount,
          percentage: item.percentage, 
          emissionLevel: item.percentage > 50 ? 'high' : item.percentage > 0 ? 'medium' : 'low' 
        })),
        requiresVehicleDetails
      }
    });
  } catch (error) {
    console.error('Error fetching route details:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch route details' });
  }
});

app.post('/api/routes/sort', async (req: Request, res: Response) => {
  try {
    const { routes, criteria } = req.body;
    if (!routes || !Array.isArray(routes) || !criteria) {
      return res.status(400).json({ success: false, error: 'Routes array and criteria are required' });
    }
    let sortedRoutes = [...routes];
    switch (criteria) {
      case 'lowest-co2':
        sortedRoutes.sort((a, b) => (a.co2Value || 0) - (b.co2Value || 0));
        break;
      case 'fastest':
        sortedRoutes.sort((a, b) => { const aTime = parseInt(a.time) || 0; const bTime = parseInt(b.time) || 0; return aTime - bTime; });
        break;
      case 'shortest':
        sortedRoutes.sort((a, b) => { const aDist = parseFloat(a.distance) || 0; const bDist = parseFloat(b.distance) || 0; return aDist - bDist; });
        break;
      case 'cheapest':
        sortedRoutes.sort((a, b) => (a.costValue || 0) - (b.costValue || 0));
        break;
      default:
        return res.status(400).json({ success: false, error: 'Invalid criteria' });
    }
    return res.json({ success: true, criteria, routes: sortedRoutes });
  } catch (error) {
    console.error('Error sorting routes:', error);
    return res.status(500).json({ success: false, error: 'Failed to sort routes' });
  }
});

function smartExtractVehicleInfo(input: string) {
  const normalized = input.toLowerCase().trim();
  const brandPatterns = [
    'honda', 'maruti', 'suzuki', 'hyundai', 'tata', 'mahindra', 'toyota', 'ford',
    'volkswagen', 'vw', 'skoda', 'renault', 'nissan', 'datsun', 'fiat', 'chevrolet',
    'bmw', 'mercedes', 'audi', 'jaguar', 'landrover', 'porsche', 'ferrari',
    'kia', 'mg', 'jeep', 'volvo', 'lexus', 'infiniti',
    'royal enfield', 'bajaj', 'tvs', 'hero', 'yamaha', 'kawasaki', 'suzuki bike',
    'ktm', 'ducati', 'harley', 'triumph', 'benelli', 'jawa', 'yezdi',
    'aprilia', 'vespa', 'piaggio'
  ];
  let detectedBrand = '';
  let detectedModel = '';
  let detectedYear = '';
  const yearMatch = normalized.match(/\b(19[9]\d|20[0-2]\d)\b/);
  if (yearMatch) {
    detectedYear = yearMatch[1];
  }
  for (const brand of brandPatterns) {
    if (normalized.includes(brand)) {
      detectedBrand = brand;
      break;
    }
  }
  if (detectedBrand) {
    let modelPart = normalized
      .replace(detectedBrand, '')
      .replace(detectedYear, '')
      .trim();
    modelPart = modelPart
      .replace(/\b(bike|car|vehicle|model|cc|kmpl)\b/g, '')
      .trim();
    detectedModel = modelPart || '';
  }
  return { brand: detectedBrand, model: detectedModel, year: detectedYear };
}

app.post('/api/vehicle/recognize', async (req: Request, res: Response) => {
  try {
    const { vehicleInput, fuelType: fuelTypeHint, mileageHint } = req.body;
    if (!vehicleInput) {
      return res.status(400).json({ success: false, error: 'Vehicle input is required' });
    }
    console.log('🔍 Searching for vehicle:', vehicleInput);
    const extracted = smartExtractVehicleInfo(vehicleInput);
    if (!extracted.brand) {
      return res.json({ success: false, message: 'Could not identify vehicle brand. Please enter company name (e.g., Honda, Maruti, Royal Enfield)' });
    }
    console.log('✓ Extracted:', extracted);
    const requestedModel = fuelTypeHint ? `${extracted.model} ${fuelTypeHint}` : extracted.model;
    let vehicleData = await getVehicleSpecsFromAI(extracted.brand, requestedModel, extracted.year, fuelTypeHint);
    if (vehicleData) {
      const normalizeFuel = (s?: string) => {
        const t = String(s || '').toLowerCase();
        if (t.includes('hybrid')) return 'hybrid';
        if (t.includes('diesel')) return 'diesel';
        if (t.includes('electric') || t.includes('ev')) return 'electric';
        if (t.includes('petrol') || t.includes('gasoline')) return 'petrol';
        return '';
      };
      const currentTopFuel = normalizeFuel((vehicleData as any).fuelType) || '';
      const engineText = String((vehicleData as any).engineType || '').toLowerCase();
      const looksHybrid = engineText.includes('hybrid');
      const wantFuel = normalizeFuel(fuelTypeHint);
      const variants = (vehicleData as any).variants as any[] | undefined;
      const hasMatchingVariant = !!(variants && wantFuel && variants.some(v => normalizeFuel(v?.fuelType) === wantFuel));
      if (fuelTypeHint && !hasMatchingVariant) {
        const mismatch = (wantFuel && currentTopFuel && wantFuel !== currentTopFuel) || (wantFuel !== 'hybrid' && looksHybrid);
        if (mismatch) {
          const forcedModel = `${extracted.model} ${fuelTypeHint}`.trim();
          const retry = await getVehicleSpecsFromAI(extracted.brand, forcedModel, extracted.year, fuelTypeHint);
          if (retry) {
            vehicleData = retry;
          }
        }
      }
    }
    if (vehicleData) {
      let chosen: any = undefined;
      const variants = (vehicleData as any).variants as any[] | undefined;
      const normalizeFuel = (s?: string) => {
        const t = String(s || '').toLowerCase();
        if (t.includes('hybrid')) return 'hybrid';
        if (t.includes('diesel')) return 'diesel';
        if (t.includes('electric') || t.includes('ev')) return 'electric';
        if (t.includes('petrol') || t.includes('gasoline')) return 'petrol';
        return '';
      };
      const inferFuelFromVariant = (v: any) => {
        const ft = normalizeFuel(v?.fuelType);
        if (ft) return ft;
        const eng = String(v?.engine || '').toLowerCase();
        if (eng.includes('hybrid')) return 'hybrid';
        if (eng.includes('diesel')) return 'diesel';
        if (eng.includes('electric')) return 'electric';
        if (eng.includes('petrol') || eng.includes('gasoline')) return 'petrol';
        const name = String(v?.name || '').toLowerCase();
        if (name.includes('hybrid')) return 'hybrid';
        return '';
      };
      if (variants && variants.length) {
        if (fuelTypeHint) {
          const ft = normalizeFuel(fuelTypeHint);
          const score = (v: any) => {
            const vf = normalizeFuel(v?.fuelType);
            const inf = inferFuelFromVariant(v);
            const eng = String(v?.engine || '').toLowerCase();
            const name = String(v?.name || '').toLowerCase();
            let s = 0;
            if (vf === ft) s += 4;
            if (inf === ft) s += 3;
            const hasHybrid = eng.includes('hybrid') || name.includes('hybrid');
            if (ft === 'hybrid' && hasHybrid) s += 2;
            if (ft !== 'hybrid' && hasHybrid) s -= 3;
            return s;
          };
          chosen = variants.slice().sort((a,b) => score(b)-score(a))[0] || variants[0];
        } else {
          chosen = variants[0];
        }
      }
      const specs = {
        engine: (chosen?.engine) || (vehicleData as any).engineType || `${(vehicleData as any).engineSize}cc engine`,
        power: (chosen?.power) || (vehicleData as any).power || 'N/A',
        torque: (chosen?.torque) || (vehicleData as any).torque || 'N/A',
        transmission: (chosen?.transmission) || (vehicleData as any).transmission || 'N/A',
        bore: (vehicleData as any).bore || 'N/A',
        mileage: mileageHint || (chosen?.mileage) || (vehicleData as any).mileage || 'N/A',
        fuelType: (fuelTypeHint || (chosen?.fuelType) || (vehicleData as any).fuelType || 'petrol'),
        emissionStandard: (vehicleData as any).emissionStandard || 'N/A',
        year: (vehicleData as any).year || extracted.year || new Date().getFullYear(),
        category: (vehicleData as any).type || 'car'
      };
      return res.json({
        success: true,
        vehicle: {
          brand: (vehicleData as any).brand ? (vehicleData as any).brand.charAt(0).toUpperCase() + (vehicleData as any).brand.slice(1) : extracted.brand,
          model: (vehicleData as any).model,
          year: specs.year,
          mileage: specs.mileage,
          engineSize: (vehicleData as any).engineSize,
          fuelType: specs.fuelType
        },
        specs,
        message: `✓ Recognized: ${(vehicleData as any).model}`
      });
    } else {
      const isLikelyMotorcycle = vehicleInput.toLowerCase().includes('bike') ||
                                 vehicleInput.toLowerCase().includes('cc') ||
                                 extracted.brand.includes('royal') ||
                                 extracted.brand.includes('bajaj') ||
                                 extracted.brand.includes('hero');
      return res.json({
        success: false,
        message: `Could not find "${extracted.brand} ${extracted.model}" using online services. Please check spelling or enter details manually.`,
        suggestion: {
          brand: extracted.brand.charAt(0).toUpperCase() + extracted.brand.slice(1),
          model: extracted.model,
          year: extracted.year || new Date().getFullYear(),
          type: isLikelyMotorcycle ? 'motorcycle' : 'car'
        }
      });
    }
  } catch (error) {
    console.error('❌ Error recognizing vehicle:', error);
    return res.status(500).json({ success: false, error: 'Failed to recognize vehicle. Please try again.' });
  }
});

async function getVehicleSpecsFromAI(brand: string, model: string, year?: string, fuelTypeHint?: string) {
  console.log(`\n🤖 Asking Gemini (REST) for: ${brand} ${model} ${year || ''}`);
  const prompt = `You are a strict automotive specification extractor.
Return precise, real-world technical specs for: ${brand} ${model} ${year || 'latest model'}.

User-specified target fuel type (if applicable): ${fuelTypeHint || 'N/A'}.
When multiple factory variants exist (different transmissions, fuel types, or engine tunes), prefer the variant matching the target fuel type for the top-level fields. Still include a full variants array with exact values and a fuelType per variant.

Output ONLY valid JSON. If multiple factory variants exist (different transmissions, fuel types, or engine tunes), include them in a variants array with exact values. Do not guess; leave fields "N/A" if unknown.

{
  "fullName": "Honda CB350",
  "engineType": "348.36cc, air-cooled, 4-stroke, single-cylinder, PGM-FI",
  "engineSize": 348.36,
  "power": "20.78 bhp @ 5,500 rpm",
  "torque": "30 Nm @ 3,000 rpm",
  "transmission": "5-speed manual",
  "bore": "70 mm x 90.5 mm",
  "fuelType": "petrol",
  "mileage": "35 kmpl",
  "emissionStandard": "BS6",
  "type": "motorcycle",
  "variants": [
    {
      "name": "Manual",
      "fuelType": "petrol",
      "transmission": "5-speed manual",
      "engine": "348.36cc single-cylinder",
      "power": "20.78 bhp @ 5,500 rpm",
      "torque": "30 Nm @ 3,000 rpm",
      "mileage": "35 kmpl"
    }
  ]
}`;

  const apiVersions: ('v1'|'v1beta')[] = ['v1', 'v1beta'];
  const models = [
    'gemini-2.5-flash',
    'gemini-2.5-pro',
    'gemini-2.0-flash-exp',
    'gemini-1.5-pro',
    'gemini-1.5-flash'
  ];
  for (const api of apiVersions) {
    for (const m of models) {
      try {
        const text = await generateWithREST(api, m, prompt);
        if (!text) continue;
        console.log(`📥 Gemini response (${api}/${m}):`, text.substring(0, 200));
        let jsonText = text;
        const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (codeBlockMatch) jsonText = codeBlockMatch[1];
        const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) continue;
        const data = JSON.parse(jsonMatch[0]);
        return {
          brand,
          model: data.fullName || model,
          year: year || new Date().getFullYear().toString(),
          engineType: data.engineType,
          engineSize: data.engineSize,
          power: data.power,
          torque: data.torque,
          mileage: data.mileage,
          transmission: data.transmission,
          bore: data.bore,
          fuelType: data.fuelType,
          emissionStandard: data.emissionStandard,
          type: data.type || 'car',
          source: `Gemini AI (${api}/${m})`,
          variants: Array.isArray(data.variants) ? data.variants : undefined
        } as any;
      } catch (e) {
        console.error('REST parse error:', e);
      }
    }
  }
  console.log('❌ No valid JSON found (REST multi-version)');
  return null;
}

app.listen(PORT, () => {
  console.log(`🚀 Eco-Route API server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});

export default app;


