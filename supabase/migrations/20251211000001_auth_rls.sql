-- RLS Policies for Admin Access
-- All authenticated users (admins) can perform all operations

-- Bookings: Admins can do everything
create policy "Admins can do everything on bookings"
  on bookings for all to authenticated
  using (true) with check (true);

-- Drivers: Admins can manage drivers
create policy "Admins can manage drivers"
  on drivers for all to authenticated
  using (true) with check (true);

-- Service Slots: Admins can manage slots
create policy "Admins can manage slots"
  on service_slots for all to authenticated
  using (true) with check (true);

-- App Config: Admins can manage config
create policy "Admins can manage config"
  on app_config for all to authenticated
  using (true) with check (true);
