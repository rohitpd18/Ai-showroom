-- Create vehicles table
create table public.vehicles (
  id uuid not null default gen_random_uuid(),
  make text not null,
  model text not null,
  year integer not null,
  license_plate text not null unique,
  vin text,
  status text not null default 'active' check (status in ('active', 'maintenance', 'retired')),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint vehicles_pkey primary key (id)
);

-- Enable RLS
alter table public.vehicles enable row level security;

-- Policies (simplified for this project, assuming authenticated users are admins/drivers)
create policy "Allow all operations for authenticated users"
on public.vehicles
for all
to authenticated
using (true)
with check (true);

-- Add updated_at trigger
create trigger handle_updated_at before update on public.vehicles
  for each row execute procedure moddatetime (updated_at);
