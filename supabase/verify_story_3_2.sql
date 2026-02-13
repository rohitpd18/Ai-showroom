-- Create a test customer if not exists
INSERT INTO customers (id, name, phone)
VALUES ('00000000-0000-0000-0000-000000000001', 'Test Customer', '+1234567890')
ON CONFLICT (id) DO NOTHING;

-- Insert a booking with 'on_call' status
INSERT INTO bookings (customer_id, status, vehicle_details)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'on_call',
  '{"make": "Tesla", "model": "Model 3", "year": 2023, "plate": "TEST-123"}'
);

-- Query it back to verify
SELECT * FROM bookings WHERE status = 'on_call';
