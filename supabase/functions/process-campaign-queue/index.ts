
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { createCorsResponse, createErrorResponse, createJsonResponse } from "../_shared/cors.ts";
import { OUTBOUND_CALL_DELAY_MS } from "../_shared/constants.ts";

const MAX_CONCURRENT_CALLS = 5;

interface ProcessQueueRequest {
    campaign_id: string;
}

Deno.serve(async (req: Request) => {
    if (req.method === "OPTIONS") return createCorsResponse();

    try {
        const { campaign_id } = await req.json() as ProcessQueueRequest;
        if (!campaign_id) return createErrorResponse("Missing campaign_id", 400);

        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        // Use SERVICE_ROLE_JWT for internal Edge Function calls (JWT format required for auth)
        const serviceRoleJwt = Deno.env.get("SERVICE_ROLE_JWT") || supabaseServiceKey;
        const supabase = createClient(supabaseUrl, supabaseServiceKey);

        // 1. Check Campaign Status
        const { data: campaign, error: campaignError } = await supabase
            .from("campaigns")
            .select("status, custom_context")
            .eq("id", campaign_id)
            .single();

        if (campaignError || !campaign) return createErrorResponse("Campaign not found", 404);
        if (campaign.status !== "running") return createJsonResponse({ message: "Campaign not running" });

        // 2. Check Emergency Mode
        const { data: emergency } = await supabase
            .from("app_config")
            .select("value")
            .eq("key", "emergency_mode")
            .single();

        if (emergency?.value === true || emergency?.value === "true") {
            // Auto-pause
            await supabase.from("campaigns").update({ status: "paused" }).eq("id", campaign_id);
            return createJsonResponse({ message: "Paused due to Emergency Mode" });
        }

        // 3. Check Slot Availability (Simplified: Check if ANY slot has capacity > 0)
        // Ideally we check total capacity vs total bookings, but for now this matches existing logic
        // Only run this check periodically or if we suspect we are full? 
        // Let's do a quick check: Find ONE slot with space.
        // We can improve this with a proper RPC later.
        /* 
        const { data: slots } = await supabase
            .from("service_slots")
            .select("id")
            .gt("capacity", 0) // This is raw capacity, doesn't account for bookings if capacity is static
            // Assuming simplified model where we just check if we can book
            .limit(1);
        */

        // 4. Check Concurrency
        const { count: activeCalls, error: countError } = await supabase
            .from("campaign_calls")
            .select("*", { count: "exact", head: true })
            .eq("campaign_id", campaign_id)
            .eq("call_status", "ringing");

        if (countError) return createErrorResponse("DB Error", 500);

        const availableSlots = MAX_CONCURRENT_CALLS - (activeCalls || 0);
        if (availableSlots <= 0) {
            return createJsonResponse({ message: "Max concurrency reached" });
        }

        // 5. Fetch Candidates
        const { data: candidates, error: fetchError } = await supabase
            .from("campaign_calls")
            .select("id, customer_phone, customer_name")
            .eq("campaign_id", campaign_id)
            .eq("call_status", "queued")
            .order("created_at")
            .limit(availableSlots);

        if (fetchError) return createErrorResponse("Fetch Error", 500);
        if (!candidates || candidates.length === 0) {
            // Check if any calls are still ringing. If 0 ringing and 0 queued -> Complete Campaign
            if ((activeCalls || 0) === 0) {
                await supabase.from("campaigns").update({ status: "completed" }).eq("id", campaign_id);
                return createJsonResponse({ message: "Campaign completed" });
            }
            return createJsonResponse({ message: "No queued calls" });
        }

        // 6. Trigger Calls
        const results = [];
        for (let i = 0; i < candidates.length; i++) {
            const call = candidates[i];

            // Stagger calls
            if (i > 0) await new Promise(r => setTimeout(r, OUTBOUND_CALL_DELAY_MS));

            // Invoke outbound-call-trigger (internal invoke)
            // We use fetch to call the OTHER edge function to keep logic separated
            console.log(`[process-campaign-queue] Triggering call for ${call.customer_phone}`);

            const response = await fetch(`${supabaseUrl}/functions/v1/outbound-call-trigger`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${serviceRoleJwt}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    campaign_call_id: call.id,
                    customer_phone: call.customer_phone,
                    customer_name: call.customer_name,
                    custom_context: campaign.custom_context
                })
            });

            const responseBody = await response.text();
            console.log(`[process-campaign-queue] Trigger response for ${call.id}: status=${response.status}, body=${responseBody}`);

            results.push({ id: call.id, status: response.status, body: responseBody });
        }

        return createJsonResponse({
            success: true,
            triggered: results.length,
            concurrency: {
                active: activeCalls,
                limit: MAX_CONCURRENT_CALLS,
                triggered: results.length
            }
        });

    } catch (error) {
        return createErrorResponse(error.message, 500);
    }
});
