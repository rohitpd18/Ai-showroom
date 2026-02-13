-- Story 4.2: Driver Mobile View - Database Prerequisites
-- Task 0.1: Add user_id column to drivers table for auth linkage
-- Task 0.2: Create driver-specific RLS policy for bookings
-- Task 0.3: Add address column to customers table

-- ============================================================================
-- Task 0.1: Add user_id to drivers table
-- Links drivers to auth.users for role-based routing
-- ============================================================================

ALTER TABLE drivers ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) UNIQUE;
CREATE INDEX IF NOT EXISTS idx_drivers_user_id ON drivers(user_id);

-- ============================================================================
-- Task 0.2: RLS Policy for Driver Booking Access
-- Drivers can only see bookings assigned to them
-- NOTE: We add this as ADDITIONAL policy, not replacing admin policy
-- ============================================================================

-- First check if policy exists, then create if not
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'bookings' 
    AND policyname = 'Drivers can view own assigned bookings'
  ) THEN
    CREATE POLICY "Drivers can view own assigned bookings"
      ON bookings FOR SELECT TO authenticated
      USING (
        -- Driver can see bookings assigned to them
        assigned_driver_id = (
          SELECT id FROM drivers WHERE user_id = auth.uid()
        )
        OR
        -- OR they're not a driver (manager/admin) - check if no driver record for this user
        NOT EXISTS (
          SELECT 1 FROM drivers WHERE user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- ============================================================================
-- Task 0.3: Add address column to customers table
-- Used for pickup location display on driver view
-- ============================================================================

ALTER TABLE customers ADD COLUMN IF NOT EXISTS address TEXT;

-- Update existing customers with placeholder address for testing
UPDATE customers 
SET address = 'Sector 18, Noida, UP' 
WHERE address IS NULL;
