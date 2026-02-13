-- Migration: Story 4.1 Security & Data Integrity Fixes
-- 1. Revoke public access to assign_driver_to_booking RPC
-- 2. Add DELETE trigger handler for driver release

-- ============================================================================
-- FIX 1: Revoke Public RPC Access
-- The function should only be callable by triggers, not by end users
-- ============================================================================

REVOKE EXECUTE ON FUNCTION assign_driver_to_booking(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION assign_driver_to_booking(UUID) FROM authenticated;
REVOKE EXECUTE ON FUNCTION assign_driver_to_booking(UUID) FROM anon;

-- ============================================================================
-- FIX 2: Add DELETE trigger to release driver when booking is deleted
-- Prevents "ghost busy" drivers when bookings are hard-deleted
-- ============================================================================

CREATE OR REPLACE FUNCTION handle_booking_deletion()
RETURNS TRIGGER AS $$
DECLARE
  v_other_booking_count INT;
BEGIN
  -- Only process if deleted booking had an assigned driver
  IF OLD.assigned_driver_id IS NOT NULL THEN
    
    -- Check if driver has other active bookings
    SELECT COUNT(*) INTO v_other_booking_count
    FROM bookings
    WHERE assigned_driver_id = OLD.assigned_driver_id
      AND id != OLD.id
      AND status IN ('confirmed', 'in_progress');
    
    -- Only release driver if no other active bookings
    IF v_other_booking_count = 0 THEN
      UPDATE drivers
      SET status = 'available'
      WHERE id = OLD.assigned_driver_id
        AND status = 'busy'; -- Only update if currently busy
    END IF;
  END IF;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for DELETE operations
CREATE TRIGGER release_driver_on_delete
BEFORE DELETE ON bookings
FOR EACH ROW
EXECUTE FUNCTION handle_booking_deletion();
