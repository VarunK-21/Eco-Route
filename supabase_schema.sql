-- Eco-Route Travel History Table
-- Run this SQL in your Supabase SQL Editor

CREATE TABLE IF NOT EXISTS travel_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  from_location TEXT NOT NULL,
  to_location TEXT NOT NULL,
  from_lat DOUBLE PRECISION NOT NULL,
  from_lng DOUBLE PRECISION NOT NULL,
  to_lat DOUBLE PRECISION NOT NULL,
  to_lng DOUBLE PRECISION NOT NULL,
  transport_mode TEXT NOT NULL,
  distance_km DOUBLE PRECISION NOT NULL,
  duration_minutes INTEGER NOT NULL,
  co2_emissions_g DOUBLE PRECISION NOT NULL,
  cost_rupees DOUBLE PRECISION,
  vehicle_info JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create an index on user_id for faster queries
CREATE INDEX IF NOT EXISTS idx_travel_history_user_id ON travel_history(user_id);

-- Create an index on created_at for sorting
CREATE INDEX IF NOT EXISTS idx_travel_history_created_at ON travel_history(created_at DESC);

-- Vehicles Table
CREATE TABLE IF NOT EXISTS vehicles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  fuel_type TEXT NOT NULL,
  mileage TEXT,
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('car', 'bike')),
  specs JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for vehicles
CREATE INDEX IF NOT EXISTS idx_vehicles_user_id ON vehicles(user_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_created_at ON vehicles(created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE travel_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

-- Create a policy that allows users to read their own data
-- For now, we'll allow all reads and writes (you can restrict this later with authentication)
CREATE POLICY "Allow all operations for authenticated users" ON travel_history
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Vehicles policies
CREATE POLICY "Allow all operations for vehicles" ON vehicles
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Alternative: If you want to restrict to user_id matching
-- CREATE POLICY "Users can only see their own data" ON travel_history
--   FOR ALL
--   USING (user_id = current_setting('app.user_id', true))
--   WITH CHECK (user_id = current_setting('app.user_id', true));

