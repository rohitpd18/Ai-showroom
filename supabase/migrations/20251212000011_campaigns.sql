-- Migration: campaigns table and campaign_calls table
-- Story 3.5: Outbound Campaign Manager

-- Campaign status enum
CREATE TYPE campaign_status AS ENUM ('draft', 'running', 'paused', 'completed');

-- Campaign call status enum  
CREATE TYPE campaign_call_status AS ENUM ('queued', 'ringing', 'completed', 'failed');

-- Campaigns table
CREATE TABLE campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    status campaign_status NOT NULL DEFAULT 'draft',
    custom_context TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Campaign calls table
CREATE TABLE campaign_calls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    customer_phone TEXT NOT NULL,
    customer_name TEXT,
    call_status campaign_call_status NOT NULL DEFAULT 'queued',
    booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
    vapi_call_id TEXT,
    call_direction TEXT DEFAULT 'outbound',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_campaign_calls_campaign_id ON campaign_calls(campaign_id);
CREATE INDEX idx_campaign_calls_call_status ON campaign_calls(call_status);
CREATE INDEX idx_campaign_calls_vapi_call_id ON campaign_calls(vapi_call_id);
CREATE INDEX idx_campaigns_status ON campaigns(status);

-- Updated_at trigger for campaigns
CREATE OR REPLACE FUNCTION update_campaigns_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER campaigns_updated_at_trigger
    BEFORE UPDATE ON campaigns
    FOR EACH ROW
    EXECUTE FUNCTION update_campaigns_updated_at();

-- RLS Policies
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_calls ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users full access to campaigns
CREATE POLICY "Authenticated users can view campaigns"
    ON campaigns FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Authenticated users can insert campaigns"
    ON campaigns FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Authenticated users can update campaigns"
    ON campaigns FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Authenticated users can delete campaigns"
    ON campaigns FOR DELETE
    TO authenticated
    USING (true);

-- Allow authenticated users full access to campaign_calls
CREATE POLICY "Authenticated users can view campaign_calls"
    ON campaign_calls FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Authenticated users can insert campaign_calls"
    ON campaign_calls FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Authenticated users can update campaign_calls"
    ON campaign_calls FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Authenticated users can delete campaign_calls"
    ON campaign_calls FOR DELETE
    TO authenticated
    USING (true);
