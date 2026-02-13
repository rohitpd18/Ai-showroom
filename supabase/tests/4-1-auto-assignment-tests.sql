-- Verification Tests for Story 4.1: Auto-Assignment Logic
-- Run these tests against your Supabase database to verify trigger behavior

-- ============================================================================
-- TEST SETUP: Create test data
-- ============================================================================

BEGIN;

-- Clean up any existing test data
DELETE FROM bookings WHERE vehicle_details->>'test_marker' = 'story-4-1-test';
DELETE FROM drivers WHERE phone LIKE '+test-4-1%';
DELETE FROM customers WHERE phone LIKE '+test-4-1%';
DELETE FROM service_slots WHERE id IN (SELECT id FROM service_slots WHERE slot_time::date = '2099-12-31');

-- Create test customer
INSERT INTO customers (id, name, phone)
VALUES ('a1111111-1111-1111-1111-111111111111', 'Test Customer 4.1', '+test-4-1-customer');

-- Create test service slot
INSERT INTO service_slots (id, slot_time, capacity, booked_count)
VALUES ('b1111111-1111-1111-1111-111111111111', '2099-12-31 10:00:00+00', 10, 0);

-- Create test drivers (in order of created_at for FIFO testing)
INSERT INTO drivers (id, name, phone, status, created_at)
VALUES 
  ('d1111111-1111-1111-1111-111111111111', 'Driver Alpha', '+test-4-1-driver-1', 'available', '2024-01-01 00:00:00+00'),
  ('d2222222-2222-2222-2222-222222222222', 'Driver Beta', '+test-4-1-driver-2', 'available', '2024-01-02 00:00:00+00'),
  ('d3333333-3333-3333-3333-333333333333', 'Driver Gamma', '+test-4-1-driver-3', 'offline', '2024-01-03 00:00:00+00');

-- ============================================================================
-- TEST 1 (AC1): Automatic Driver Assignment on Confirmation
-- Expected: First available driver (Driver Alpha) gets assigned
-- ============================================================================

-- Create booking as pending first
INSERT INTO bookings (id, customer_id, service_slot_id, status, vehicle_details)
VALUES (
  'e1111111-1111-1111-1111-111111111111', 
  'a1111111-1111-1111-1111-111111111111',
  'b1111111-1111-1111-1111-111111111111',
  'pending',
  '{"test_marker": "story-4-1-test"}'::jsonb
);

-- Confirm the booking - trigger should fire
UPDATE bookings SET status = 'confirmed' WHERE id = 'e1111111-1111-1111-1111-111111111111';

-- Verify: Driver Alpha should be assigned and marked busy
DO $$
DECLARE
  v_booking RECORD;
  v_driver RECORD;
BEGIN
  SELECT * INTO v_booking FROM bookings WHERE id = 'e1111111-1111-1111-1111-111111111111';
  SELECT * INTO v_driver FROM drivers WHERE id = 'd1111111-1111-1111-1111-111111111111';
  
  IF v_booking.assigned_driver_id != 'd1111111-1111-1111-1111-111111111111' THEN
    RAISE EXCEPTION 'TEST 1 FAILED: Expected Driver Alpha to be assigned, got %', v_booking.assigned_driver_id;
  END IF;
  
  IF v_driver.status != 'busy' THEN
    RAISE EXCEPTION 'TEST 1 FAILED: Expected Driver Alpha status=busy, got %', v_driver.status;
  END IF;
  
  RAISE NOTICE 'TEST 1 PASSED: Driver automatically assigned on confirmation';
END $$;

-- ============================================================================
-- TEST 2 (AC2): No Available Drivers Handling
-- Expected: Booking stays unassigned, no error
-- ============================================================================

-- Mark remaining available driver as busy
UPDATE drivers SET status = 'busy' WHERE id = 'd2222222-2222-2222-2222-222222222222';

-- Create and confirm a new booking (no drivers available now)
INSERT INTO bookings (id, customer_id, service_slot_id, status, vehicle_details)
VALUES (
  'e2222222-2222-2222-2222-222222222222', 
  'a1111111-1111-1111-1111-111111111111',
  'b1111111-1111-1111-1111-111111111111',
  'confirmed',
  '{"test_marker": "story-4-1-test"}'::jsonb
);

-- Verify: Booking should have NULL assigned_driver_id
DO $$
DECLARE
  v_booking RECORD;
BEGIN
  SELECT * INTO v_booking FROM bookings WHERE id = 'e2222222-2222-2222-2222-222222222222';
  
  IF v_booking.assigned_driver_id IS NOT NULL THEN
    RAISE EXCEPTION 'TEST 2 FAILED: Expected NULL driver when none available, got %', v_booking.assigned_driver_id;
  END IF;
  
  RAISE NOTICE 'TEST 2 PASSED: Booking stays unassigned when no drivers available';
END $$;

-- ============================================================================
-- TEST 3 (AC3): Assignment on Manual Confirmation (INSERT as confirmed)
-- Expected: Available driver gets assigned immediately
-- ============================================================================

-- Make Driver Beta available again
UPDATE drivers SET status = 'available' WHERE id = 'd2222222-2222-2222-2222-222222222222';

-- Insert booking directly as confirmed (simulates AI-created booking)
INSERT INTO bookings (id, customer_id, service_slot_id, status, vehicle_details)
VALUES (
  'e3333333-3333-3333-3333-333333333333', 
  'a1111111-1111-1111-1111-111111111111',
  'b1111111-1111-1111-1111-111111111111',
  'confirmed',
  '{"test_marker": "story-4-1-test"}'::jsonb
);

-- Verify: Driver Beta should be assigned
DO $$
DECLARE
  v_booking RECORD;
  v_driver RECORD;
BEGIN
  SELECT * INTO v_booking FROM bookings WHERE id = 'e3333333-3333-3333-3333-333333333333';
  SELECT * INTO v_driver FROM drivers WHERE id = 'd2222222-2222-2222-2222-222222222222';
  
  IF v_booking.assigned_driver_id != 'd2222222-2222-2222-2222-222222222222' THEN
    RAISE EXCEPTION 'TEST 3 FAILED: Expected Driver Beta to be assigned on INSERT, got %', v_booking.assigned_driver_id;
  END IF;
  
  IF v_driver.status != 'busy' THEN
    RAISE EXCEPTION 'TEST 3 FAILED: Expected Driver Beta status=busy, got %', v_driver.status;
  END IF;
  
  RAISE NOTICE 'TEST 3 PASSED: Driver assigned on INSERT with status=confirmed';
END $$;

-- ============================================================================
-- TEST 4 (AC4): Assignment Rollback on Cancellation
-- Expected: Driver released back to available
-- ============================================================================

-- Cancel booking from Test 1
UPDATE bookings SET status = 'cancelled' WHERE id = 'e1111111-1111-1111-1111-111111111111';

-- Verify: Driver Alpha should be available again
DO $$
DECLARE
  v_driver RECORD;
  v_booking RECORD;
BEGIN
  SELECT * INTO v_driver FROM drivers WHERE id = 'd1111111-1111-1111-1111-111111111111';
  SELECT * INTO v_booking FROM bookings WHERE id = 'e1111111-1111-1111-1111-111111111111';
  
  IF v_driver.status != 'available' THEN
    RAISE EXCEPTION 'TEST 4 FAILED: Expected Driver Alpha status=available after cancel, got %', v_driver.status;
  END IF;
  
  -- assigned_driver_id should remain for history
  IF v_booking.assigned_driver_id IS NULL THEN
    RAISE EXCEPTION 'TEST 4 FAILED: assigned_driver_id should remain for history';
  END IF;
  
  RAISE NOTICE 'TEST 4 PASSED: Driver released on cancellation, assignment preserved for history';
END $$;

-- ============================================================================
-- TEST 5: Edge Case - Driver with multiple bookings
-- Expected: Driver stays busy if has other active bookings
-- ============================================================================

-- Driver Beta still has booking e3333333, create another booking for same driver
-- First make a driver available, assign them, then give them a second booking
UPDATE drivers SET status = 'available' WHERE id = 'd1111111-1111-1111-1111-111111111111';

INSERT INTO bookings (id, customer_id, service_slot_id, status, vehicle_details, assigned_driver_id)
VALUES (
  'e4444444-4444-4444-4444-444444444444', 
  'a1111111-1111-1111-1111-111111111111',
  'b1111111-1111-1111-1111-111111111111',
  'confirmed',
  '{"test_marker": "story-4-1-test"}'::jsonb,
  'd1111111-1111-1111-1111-111111111111'
);
UPDATE drivers SET status = 'busy' WHERE id = 'd1111111-1111-1111-1111-111111111111';

INSERT INTO bookings (id, customer_id, service_slot_id, status, vehicle_details, assigned_driver_id)
VALUES (
  'e5555555-5555-5555-5555-555555555555', 
  'a1111111-1111-1111-1111-111111111111',
  'b1111111-1111-1111-1111-111111111111',
  'confirmed',
  '{"test_marker": "story-4-1-test"}'::jsonb,
  'd1111111-1111-1111-1111-111111111111'
);

-- Cancel one booking - driver should stay busy
UPDATE bookings SET status = 'cancelled' WHERE id = 'e4444444-4444-4444-4444-444444444444';

DO $$
DECLARE
  v_driver RECORD;
BEGIN
  SELECT * INTO v_driver FROM drivers WHERE id = 'd1111111-1111-1111-1111-111111111111';
  
  IF v_driver.status != 'busy' THEN
    RAISE EXCEPTION 'TEST 5 FAILED: Driver with multiple bookings should stay busy, got %', v_driver.status;
  END IF;
  
  RAISE NOTICE 'TEST 5 PASSED: Driver with multiple bookings stays busy after one cancellation';
END $$;

-- ============================================================================
-- CLEANUP
-- ============================================================================

RAISE NOTICE '';
RAISE NOTICE '============================================';
RAISE NOTICE 'ALL TESTS PASSED - Story 4.1 Verified ✅';
RAISE NOTICE '============================================';

ROLLBACK; -- Clean up all test data
