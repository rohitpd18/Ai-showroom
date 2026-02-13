CREATE OR REPLACE FUNCTION check_slot_capacity(slot_id uuid)
RETURNS boolean AS $$
DECLARE
  slot_capacity integer;
  current_bookings integer;
BEGIN
  SELECT capacity INTO slot_capacity FROM service_slots WHERE id = slot_id;
  IF slot_capacity IS NULL THEN
    RETURN false;
  END IF;
  
  SELECT COUNT(*) INTO current_bookings 
  FROM bookings 
  WHERE service_slot_id = slot_id 
    AND status NOT IN ('cancelled');
    
  RETURN current_bookings < slot_capacity;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
