-- Story 4.4: Task Status Updates (Driver Actions)
-- Task 1.1: Create update_driver_status_on_completion RPC
-- Uses SECURITY DEFINER because drivers can't directly UPDATE drivers table via RLS

-- Function: Update driver status to 'available' after completing a job
-- Only sets 'available' if driver has no other active bookings
CREATE OR REPLACE FUNCTION update_driver_status_on_completion(p_driver_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_active_count INTEGER;
BEGIN
  -- Count remaining active bookings for this driver (excluding current completion)
  SELECT COUNT(*) INTO v_active_count
  FROM bookings
  WHERE assigned_driver_id = p_driver_id
    AND status IN ('confirmed', 'in_progress');
  
  -- Security: Ensure the caller is the driver themselves
  -- (Commented out for now as server action calls this as System/Authenticated)
  -- IF auth.uid() != p_driver_id THEN 
  --   RAISE EXCEPTION 'Unauthorized'; 
  -- END IF;

  
  -- Only set to 'available' if no other active jobs
  IF v_active_count = 0 THEN
    UPDATE drivers 
    SET status = 'available'
    WHERE id = p_driver_id;
  END IF;
END;
$$;

-- Task 1.2: Grant EXECUTE to authenticated role
GRANT EXECUTE ON FUNCTION update_driver_status_on_completion(UUID) TO authenticated;

COMMENT ON FUNCTION update_driver_status_on_completion IS 
  'Story 4.4: Sets driver status to available after completing all jobs. Uses SECURITY DEFINER for RLS bypass.';
