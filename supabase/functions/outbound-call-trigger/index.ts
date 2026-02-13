import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {
    createCorsResponse,
    createJsonResponse,
    createErrorResponse,
} from "../_shared/cors.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { OUTBOUND_CALL_DELAY_MS } from "../_shared/constants.ts";

// Vapi uses /call/phone for outbound phone calls
const VAPI_API_URL = "https://api.vapi.ai/call/phone";

interface OutboundCallRequest {
    campaign_call_id: string;
    customer_phone: string;
    customer_name?: string;
    custom_context?: string;
}

/**
 * Outbound Call Trigger Edge Function
 * Story 3.5: Outbound Campaign Manager
 * 
 * Triggers a single outbound call via Vapi API
 * AC3: Outbound Call Triggering via Vapi
 * AC6: Custom Context Instructions
 */
Deno.serve(async (req: Request): Promise<Response> => {
    // Handle CORS preflight
    if (req.method === "OPTIONS") {
        return createCorsResponse();
    }

    if (req.method !== "POST") {
        return createErrorResponse("Method not allowed", 405);
    }

    try {
        // Parse request body
        const body: OutboundCallRequest = await req.json();
        const { campaign_call_id, customer_phone, customer_name, custom_context } = body;

        if (!campaign_call_id || !customer_phone) {
            return createErrorResponse("Missing required fields", 400);
        }

        // Get environment variables
        const vapiApiKey = Deno.env.get("VAPI_API_KEY");
        const vapiPhoneId = Deno.env.get("VAPI_PHONE_ID");
        const vapiAssistantId = Deno.env.get("VAPI_ASSISTANT_ID");
        const supabaseUrl = Deno.env.get("SUPABASE_URL");
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

        if (!vapiApiKey || !vapiPhoneId) {
            console.error("[outbound-call-trigger] Missing Vapi credentials");
            return createErrorResponse("Vapi configuration error", 500);
        }

        // Initialize Supabase client
        const supabase = createClient(supabaseUrl!, supabaseServiceKey!);

        console.log(`[outbound-call-trigger] Calling ${customer_phone}`);

        // Build request payload
        // If we have a pre-configured assistant, use assistantId
        // Otherwise, create inline assistant with overrides
        let vapiPayload: Record<string, unknown>;

        // CRITICAL: For transient assistants, we must set server.url INSIDE the assistant object
        // For saved assistants with assistantId, we use assistantOverrides.server.url
        const webhookServerUrl = `${supabaseUrl}/functions/v1/vapi-webhook-handler`;
        console.log(`[outbound-call-trigger] Using webhook server: ${webhookServerUrl}`);

        if (vapiAssistantId) {
            // Use pre-configured assistant (recommended)
            // The server.url in assistantOverrides tells Vapi where to send webhooks
            vapiPayload = {
                phoneNumberId: vapiPhoneId,
                assistantId: vapiAssistantId,
                customer: {
                    number: customer_phone,
                    name: customer_name,
                    numberE164CheckEnabled: false,
                },
                assistantOverrides: {
                    // Override the server URL to ensure webhooks come to us
                    server: {
                        url: webhookServerUrl,
                    },
                    variableValues: {
                        customerName: customer_name || "Customer",
                        customContext: custom_context || "",
                    },
                },
                metadata: {
                    campaign_call_id,
                    direction: "outbound",
                },
            };
        } else {
            // Create inline/transient assistant (fallback)
            const systemPrompt = `You are a helpful service assistant for Ikka Car Showroom.
You are making an outbound call to a customer.
${customer_name ? `The customer's name is ${customer_name}.` : ""}

Your goal is to:
1. Greet the customer professionally
2. Ask if they would like to schedule a service appointment
3. If interested, help them book a slot

${custom_context || ""}

Be concise, friendly, and professional. If they're not interested, thank them politely.

[Language & Gender]
- Always respond in Hindi.
- You are a female assistant. Use feminine verb forms in Hindi (e.g., "सकती हूं" not "सकता हूं", "करती हूं" not "करता हूं", "थी" not "था").`;

            const firstMessage = customer_name
                ? `Hi ${customer_name}, this is Ikka Car Showroom calling. Do you have a moment?`
                : "Hi, this is Ikka Car Showroom calling. Do you have a moment?";

            vapiPayload = {
                phoneNumberId: vapiPhoneId,
                customer: {
                    number: customer_phone,
                    name: customer_name,
                    numberE164CheckEnabled: false,
                },
                assistant: {
                    name: "Ikka Service Assistant",
                    firstMessage,
                    // CRITICAL: server.url inside assistant tells Vapi where to send webhooks
                    server: {
                        url: webhookServerUrl,
                    },
                    transcriber: {
                        provider: "cartesia",
                        model: "ink-whisper",
                        language: "hi",
                    },
                    model: {
                        provider: "openai",
                        model: "gpt-4o-mini",
                        systemPrompt: systemPrompt,
                    },
                    voice: {
                        provider: "11labs",
                        voiceId: "kiaJRdXJzloFWi6AtFBf",
                        model: "eleven_flash_v2_5",
                    },
                    silenceTimeoutSeconds: 30,
                    maxDurationSeconds: 300,
                    endCallMessage: "Thank you for your time. Goodbye!",
                },
                metadata: {
                    campaign_call_id,
                    direction: "outbound",
                },
            };
        }

        // Call Vapi API
        const vapiResponse = await fetch(VAPI_API_URL, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${vapiApiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(vapiPayload),
        });

        if (!vapiResponse.ok) {
            const errorText = await vapiResponse.text();
            console.error("[outbound-call-trigger] Vapi error:", vapiResponse.status, errorText);

            // Mark call as failed
            await supabase
                .from("campaign_calls")
                .update({ call_status: "failed" })
                .eq("id", campaign_call_id);

            return createJsonResponse({
                success: false,
                error: `Vapi API error: ${vapiResponse.status}`,
                details: errorText,
            });
        }

        const vapiData = await vapiResponse.json();
        const vapiCallId = vapiData.id;

        console.log(`[outbound-call-trigger] Call initiated: ${vapiCallId}`);

        // Update campaign call with vapi_call_id and status
        const { error: updateError } = await supabase
            .from("campaign_calls")
            .update({
                call_status: "ringing",
                vapi_call_id: vapiCallId,
            })
            .eq("id", campaign_call_id);

        if (updateError) {
            console.error("[outbound-call-trigger] DB update error:", updateError);
        }

        return createJsonResponse({
            success: true,
            vapi_call_id: vapiCallId,
            delay_ms: OUTBOUND_CALL_DELAY_MS,
        });
    } catch (error) {
        console.error("[outbound-call-trigger] Error:", error);
        return createErrorResponse("Internal server error", 500);
    }
});
