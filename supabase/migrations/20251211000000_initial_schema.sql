-- Enums
create type booking_status as enum ('pending', 'confirmed', 'cancelled', 'completed', 'in_progress');
create type driver_status as enum ('available', 'busy', 'offline');

-- Config Table (Emergency Mode)
create table app_config (
  key text primary key,
  value jsonb not null
);
alter table app_config enable row level security;

-- Service Slots
create table service_slots (
  id uuid primary key default gen_random_uuid(),
  slot_time timestamptz not null,
  capacity int not null default 1,
  booked_count int not null default 0,
  created_at timestamptz default now()
);
alter table service_slots enable row level security;

-- Drivers
create table drivers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  status driver_status not null default 'offline',
  current_location jsonb, -- {lat: 0, lng: 0}
  created_at timestamptz default now()
);
alter table drivers enable row level security;

-- Bookings
create table bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null, -- Links to auth.users eventually, but loose for now if needed or uuid
  vehicle_details jsonb, -- {make, model, year, plate}
  service_slot_id uuid references service_slots(id),
  assigned_driver_id uuid references drivers(id),
  status booking_status not null default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table bookings enable row level security;
