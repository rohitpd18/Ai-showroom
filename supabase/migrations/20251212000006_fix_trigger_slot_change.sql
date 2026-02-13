-- Migration: Fix trigger to handle slot_id changes correctly
-- Also handles edge case when booking moves between slots

CREATE OR REPLACE FUNCTION manage_booked_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Handle INSERT: Increment if new booking is confirmed
  IF (TG_OP = 'INSERT' AND NEW.status = 'confirmed') THEN
    UPDATE service_slots 
    SET booked_count = booked_count + 1 
    WHERE id = NEW.service_slot_id;
    
  -- Handle UPDATE: Check status transitions AND slot changes
  ELSIF (TG_OP = 'UPDATE') THEN
    -- Case 1: Slot changed while status is confirmed
    IF (OLD.status = 'confirmed' AND NEW.status = 'confirmed' AND OLD.service_slot_id != NEW.service_slot_id) THEN
      -- Decrement old slot
      UPDATE service_slots 
      SET booked_count = booked_count - 1 
      WHERE id = OLD.service_slot_id;
      -- Increment new slot
      UPDATE service_slots 
      SET booked_count = booked_count + 1 
      WHERE id = NEW.service_slot_id;
    
    -- Case 2: Transitioning TO confirmed
    ELSIF (OLD.status != 'confirmed' AND NEW.status = 'confirmed') THEN
      UPDATE service_slots 
      SET booked_count = booked_count + 1 
      WHERE id = NEW.service_slot_id;
    
    -- Case 3: Transitioning FROM confirmed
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
