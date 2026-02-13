-- Story 2.2: Caller Identification & Lookup
-- Creates customers table for phone-based lookup

-- Customers Table
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,
  name text not null,
  vehicle_model text,
  vehicle_plate text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create index on phone for fast lookups (AC4)
create index if not exists idx_customers_phone on customers(phone);

-- Enable RLS
alter table customers enable row level security;

-- RLS Policies for customers table
-- Allow service role (Edge Functions) to read all customers
create policy "Service role can read customers"
  on customers for select
  to service_role
  using (true);

-- Allow authenticated users to read customers (for dashboard)
create policy "Authenticated users can read customers"
  on customers for select
  to authenticated
  using (true);

-- Allow authenticated users to manage customers
create policy "Authenticated users can insert customers"
  on customers for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update customers"
  on customers for update
  to authenticated
  using (true);

create policy "Authenticated users can delete customers"
  on customers for delete
  to authenticated
  using (true);

-- Insert mock customer data for testing (Task 1.2)
insert into customers (phone, name, vehicle_model, vehicle_plate) values
  ('+919876543210', 'Priya Sharma', 'Hyundai Creta', 'DL01AB1234'),
  ('+919876543211', 'Rahul Kumar', 'Maruti Swift', 'MH02CD5678')
on conflict (phone) do nothing;
