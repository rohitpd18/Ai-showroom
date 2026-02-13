-- Migration: Grant permissions for booking RPC
-- Task 1.4 continued: Grant execute permission to service role
GRANT EXECUTE ON FUNCTION create_booking_atomic TO service_role;
