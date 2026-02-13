-- Ensure types exist
DO $$ BEGIN
    CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'cancelled', 'completed', 'in_progress', 'on_call');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Check and create app_config if missing
CREATE TABLE IF NOT EXISTS app_config (
  key text primary key,
  value jsonb not null
);
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- Check and create service_slots if missing
CREATE TABLE IF NOT EXISTS service_slots (
  id uuid primary key default gen_random_uuid(),
  slot_time timestamptz not null,
  capacity int not null default 1,
  booked_count int not null default 0,
  created_at timestamptz default now()
);
ALTER TABLE service_slots ENABLE ROW LEVEL SECURITY;

-- Check and create bookings if missing
CREATE TABLE IF NOT EXISTS bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null,
  vehicle_details jsonb,
  service_slot_id uuid references service_slots(id),
  assigned_driver_id uuid references drivers(id),
  status booking_status not null default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
