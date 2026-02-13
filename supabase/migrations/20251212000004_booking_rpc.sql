-- Migration: Atomic Booking RPC for Story 2.4
-- Task 1.4: Create atomic booking RPC for Vapi webhook

CREATE OR REPLACE FUNCTION create_booking_atomic(
  p_customer_id UUID,
  p_service_slot_id UUID,
  p_vehicle_details JSONB DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_booking_id UUID;
BEGIN
  INSERT INTO bookings (
    customer_id,
    service_slot_id,
    vehicle_details,
    status,
    assigned_driver_id
  ) VALUES (
    p_customer_id,
    p_service_slot_id,
    p_vehicle_details,
    'confirmed',
    NULL
  )
  RETURNING id INTO v_booking_id;
  
  RETURN jsonb_build_object(
    'success', true,
    'booking_id', v_booking_id
  );
  
EXCEPTION
  WHEN check_violation THEN
    RETURN jsonb_build_object(
      'success', false,
      'reason', 'FULL',
      'message', 'Slot capacity reached'
    );
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'reason', 'ERROR',
      'message', SQLERRM
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
