-- Test Data for Story 2.3 Verification
-- Insert service slots and bookings to test availability logic

-- Create test service slots for dates in the future
INSERT INTO public.service_slots (slot_time, capacity, booked_count)
VALUES
  ('2025-12-20T10:00:00Z', 5, 0),
  ('2025-12-20T14:00:00Z', 5, 0),
  ('2025-12-21T10:00:00Z', 1, 0),   -- Only 1 capacity for booking test
  ('2025-12-22T10:00:00Z', 10, 0);

-- Create test bookings to partially fill a slot
-- Get the slot ID for 2025-12-20T10:00:00Z
DO $$
DECLARE
  test_slot_id UUID;
  test_customer_id UUID;
BEGIN
  -- Use existing Priya customer or create a generic one
  SELECT id INTO test_customer_id FROM customers WHERE phone = '+919876543210' LIMIT 1;
  
  IF test_customer_id IS NULL THEN
    test_customer_id := gen_random_uuid();
  END IF;

  -- Get slot ID for Dec 20
  SELECT id INTO test_slot_id FROM service_slots WHERE slot_time = '2025-12-20T10:00:00Z' LIMIT 1;
  
  -- Insert 2 bookings (2/5 capacity used)
  INSERT INTO public.bookings (customer_id, service_slot_id, status, vehicle_details)
  VALUES
    (test_customer_id, test_slot_id, 'confirmed', '{"make": "Test", "model": "Car1"}'),
    (test_customer_id, test_slot_id, 'confirmed', '{"make": "Test", "model": "Car2"}');
END $$;
