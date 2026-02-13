-- Make idempotent: only add constraint if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'bookings_customer_id_fkey'
    ) THEN
        ALTER TABLE bookings
        ADD CONSTRAINT bookings_customer_id_fkey
        FOREIGN KEY (customer_id)
        REFERENCES customers(id);
    END IF;
END $$;
