-- Migration: Booking Triggers & RPC for Story 2.4
-- Implements capacity enforcement via database-level constraints and triggers

-- Task 1.1: Add CHECK constraint to service_slots
ALTER TABLE service_slots
ADD CONSTRAINT check_capacity CHECK (booked_count <= capacity);

-- Task 1.2: Create trigger function to manage booked_count
CREATE OR REPLACE FUNCTION manage_booked_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Handle INSERT: Increment if new booking is confirmed
  IF (TG_OP = 'INSERT' AND NEW.status = 'confirmed') THEN
    UPDATE service_slots 
    SET booked_count = booked_count + 1 
    WHERE id = NEW.service_slot_id;
    
  -- Handle UPDATE: Check status transitions
  ELSIF (TG_OP = 'UPDATE') THEN
    -- Transitioning TO confirmed: Increment
    IF (OLD.status != 'confirmed' AND NEW.status = 'confirmed') THEN
      UPDATE service_slots 
      SET booked_count = booked_count + 1 
      WHERE id = NEW.service_slot_id;
    
    -- Transitioning FROM confirmed: Decrement
    ELSIF (OLD.status = 'confirmed' AND NEW.status != 'confirmed') THEN
      UPDATE service_slots 
      SET booked_count = booked_count - 1 
      WHERE id = OLD.service_slot_id;
    END IF;
    
  -- Handle DELETE: Decrement if deleted booking was confirmed
  ELSIF (TG_OP = 'DELETE' AND OLD.status = 'confirmed') THEN
    UPDATE service_slots 
    SET booked_count = booked_count - 1 
    WHERE id = OLD.service_slot_id;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Task 1.3: Create trigger on bookings table
CREATE TRIGGER on_booking_change
AFTER INSERT OR UPDATE OR DELETE ON bookings
FOR EACH ROW
EXECUTE FUNCTION manage_booked_count();
