-- Disable RLS for campaign tables to allow realtime subscriptions
-- Since this app doesn't use authentication, RLS blocks realtime

ALTER TABLE campaigns DISABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_calls DISABLE ROW LEVEL SECURITY;
