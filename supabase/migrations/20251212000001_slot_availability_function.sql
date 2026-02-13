-- Migration: Slot Availability Query Logic
-- Story 2.3: Enable checking if service slots are available for a given date

-- Function to check slot availability for a given date
-- Note: bookings table uses service_slot_id FK, service_slots has slot_time
CREATE OR REPLACE FUNCTION public.check_slot_availability(
  target_date DATE
)
RETURNS TABLE(
  date DATE,
  total_capacity INT,
  booked_count INT,
  available_slots INT,
  is_available BOOLEAN
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  WITH slot_config AS (
    SELECT
      target_date as check_date,
      COALESCE(SUM(s.capacity), 0) as daily_capacity
    FROM service_slots s
    WHERE DATE(s.slot_time) = target_date
  ),
  booking_count AS (
    SELECT
      target_date as check_date,
      COUNT(b.id) as total_booked
    FROM bookings b
    INNER JOIN service_slots s ON b.service_slot_id = s.id
    WHERE DATE(s.slot_time) = target_date
      AND b.status IN ('confirmed', 'pending', 'in_progress')
  )
  SELECT
    target_date as date,
    COALESCE(sc.daily_capacity, 0)::INT as total_capacity,
    COALESCE(bc.total_booked, 0)::INT as booked_count,
    GREATEST(COALESCE(sc.daily_capacity, 0) - COALESCE(bc.total_booked, 0), 0)::INT as available_slots,
    CASE
      WHEN COALESCE(sc.daily_capacity, 0) = 0 THEN FALSE  -- Holiday/Closed
      WHEN (COALESCE(sc.daily_capacity, 0) - COALESCE(bc.total_booked, 0)) > 0 THEN TRUE
      ELSE FALSE
    END as is_available
  FROM slot_config sc
  LEFT JOIN booking_count bc ON sc.check_date = bc.check_date;
END;
$$;

-- Grant execute to authenticated and service_role
GRANT EXECUTE ON FUNCTION public.check_slot_availability(DATE) TO authenticated, service_role;

-- Add index on service_slots.slot_time for query performance (if not exists)  
CREATE INDEX IF NOT EXISTS idx_service_slots_slot_time ON public.service_slots(slot_time);

-- Add index on bookings.service_slot_id for join performance (if not exists)
CREATE INDEX IF NOT EXISTS idx_bookings_service_slot_id ON public.bookings(service_slot_id);
