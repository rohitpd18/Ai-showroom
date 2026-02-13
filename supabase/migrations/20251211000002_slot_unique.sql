-- Add unique constraint for upsert support
ALTER TABLE service_slots ADD CONSTRAINT service_slots_slot_time_key UNIQUE (slot_time);
