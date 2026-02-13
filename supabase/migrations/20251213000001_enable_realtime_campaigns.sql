-- Enable realtime for campaign tables
-- This allows the UI to receive live updates when campaign_calls status changes

-- Add campaign_calls to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE campaign_calls;

-- Also add campaigns table for campaign status changes
ALTER PUBLICATION supabase_realtime ADD TABLE campaigns;
