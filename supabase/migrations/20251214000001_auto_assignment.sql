-- Migration: Auto-Assignment Logic (Story 4.1)
-- Implements automatic driver assignment when bookings are confirmed

-- Task 1: Create assign_driver_to_booking function
CREATE OR REPLACE FUNCTION assign_driver_to_booking(p_booking_id UUID)
RETURNS VOID AS $$
DECLARE
  v_driver_id UUID;
  v_booking_status booking_status;
BEGIN
  -- Get booking status
  SELECT status INTO v_booking_status
  FROM bookings
  WHERE id = p_booking_id;

  -- Only assign if booking is confirmed
  IF v_booking_status != 'confirmed' THEN
    RETURN;
  END IF;

  -- Check if booking already has an assigned driver
  IF EXISTS (SELECT 1 FROM bookings WHERE id = p_booking_id AND assigned_driver_id IS NOT NULL) THEN
    RETURN;
  END IF;

  -- Find first available driver (FIFO by created_at)
  -- FOR UPDATE SKIP LOCKED prevents race conditions
  SELECT id INTO v_driver_id
  FROM drivers
  WHERE status = 'available'
  ORDER BY created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  -- If no available driver, exit gracefully
  IF v_driver_id IS NULL THEN
    RETURN;
  END IF;

  -- Assign driver to booking
  UPDATE bookings
  SET assigned_driver_id = v_driver_id,
      updated_at = NOW()
  WHERE id = p_booking_id;

  -- Mark driver as busy
  UPDATE drivers
  SET status = 'busy'
  WHERE id = v_driver_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Task 2: Create trigger function for on_booking_confirmed
CREATE OR REPLACE FUNCTION handle_booking_confirmation()
RETURNS TRIGGER AS $$
BEGIN
  -- Handle INSERT: If new booking is created as confirmed
  IF (TG_OP = 'INSERT' AND NEW.status = 'confirmed') THEN
    PERFORM assign_driver_to_booking(NEW.id);
    
  -- Handle UPDATE: Transitioning TO confirmed
  ELSIF (TG_OP = 'UPDATE') THEN
    IF (OLD.status != 'confirmed' AND NEW.status = 'confirmed') THEN
      PERFORM assign_driver_to_booking(NEW.id);
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Task 2.1: Create trigger on_booking_confirmed
CREATE TRIGGER on_booking_confirmed
AFTER INSERT OR UPDATE OF status ON bookings
FOR EACH ROW
EXECUTE FUNCTION handle_booking_confirmation();

-- Task 3: Create trigger function to release driver on cancellation
CREATE OR REPLACE FUNCTION handle_booking_cancellation()
RETURNS TRIGGER AS $$
DECLARE
  v_other_booking_count INT;
BEGIN
  -- Only process if transitioning TO cancelled and has an assigned driver
  IF (TG_OP = 'UPDATE' AND NEW.status = 'cancelled' AND OLD.assigned_driver_id IS NOT NULL) THEN
    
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
      WHERE id = OLD.assigned_driver_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Task 3.1: Create trigger release_driver_on_cancel
CREATE TRIGGER release_driver_on_cancel
AFTER UPDATE OF status ON bookings
FOR EACH ROW
WHEN (NEW.status = 'cancelled')
EXECUTE FUNCTION handle_booking_cancellation();
