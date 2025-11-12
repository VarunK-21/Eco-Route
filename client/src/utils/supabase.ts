import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || '';
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface TravelHistory {
  id?: string;
  user_id?: string;
  from_location: string;
  to_location: string;
  from_lat: number;
  from_lng: number;
  to_lat: number;
  to_lng: number;
  transport_mode: string;
  distance_km: number;
  duration_minutes: number;
  co2_emissions_g: number;
  cost_rupees?: number;
  vehicle_info?: {
    brand?: string;
    model?: string;
    fuelType?: string;
    mileage?: string;
  };
  created_at?: string;
}

export interface SavedVehicle {
  id?: string;
  user_id?: string;
  brand: string;
  model: string;
  fuel_type: string;
  mileage?: string;
  vehicle_type: 'car' | 'bike';
  specs?: {
    engine?: string;
    power?: string;
    torque?: string;
    transmission?: string;
    emissionStandard?: string;
    bore?: string;
  };
  created_at?: string;
  updated_at?: string;
}

