import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {
    createCorsResponse,
    createJsonResponse,
    createErrorResponse,
} from "../_shared/cors.ts";
import { validateVapiSecret } from "../_shared/auth.ts";
import { getEmergencyConfig, getSupabaseClient } from "../_shared/supabase.ts";
import {
    VapiWebhookMessage,
    VapiAssistantRequestPayload,
    createEmergencyModeResponse,
} from "../_shared/schemas.ts";
import { VAPI_DEFAULTS } from "../_shared/constants.ts";
import { lookupCustomerByPhone, CustomerInfo } from "./lookup.ts";
import { checkAvailability } from "./tools/checkAvailability.ts";
import { createBooking } from "./tools/createBooking.ts";
import { cancelBooking } from "./tools/cancelBooking.ts";

/**
 * Vapi Webhook Handler Edge Function
 *
 * Handles incoming webhooks from Vapi.ai with:
 * - CORS preflight support (AC5)
 * - x-vapi-secret header validation (AC1, AC2)
 * - Emergency mode check (AC3)
 * - Event type routing (AC1)
 * - <500ms latency (AC4)
 *
 * @see https://docs.vapi.ai/server-url
 */
Deno.serve(async (req: Request): Promise<Response> => {
    const startTime = performance.now();

    // Handle CORS preflight (AC5)
    if (req.method === "OPTIONS") {
        return createCorsResponse();
    }

    // Only allow POST requests for webhooks
    if (req.method !== "POST") {
        return createErrorResponse("Method not allowed", 405);
    }

    try {
        // Task 2: Security middleware - validate x-vapi-secret (AC1, AC2)
        const isValidAuth = validateVapiSecret(req);
        if (!isValidAuth) {
            console.warn("[vapi-webhook] Auth validation failed");
            return createErrorResponse("Unauthorized", 401);
        }

        // Parse request body early to validate it's valid JSON
        let body: unknown;
        try {
            body = await req.json();
        } catch {
            return createErrorResponse("Invalid JSON body", 400);
        }

        // Debug: Log raw payload structure
        const bodyObj = body as Record<string, unknown>;
        console.log("[vapi-webhook] Raw payload keys:", Object.keys(bodyObj));

        // Vapi sends webhooks in two formats:
        // 1. Direct: { type: "...", call: {...} }
        // 2. Wrapped: { message: { type: "...", call: {...} } }
        let actualPayload: unknown = body;

        // Check if wrapped in message
        if (bodyObj.message && typeof bodyObj.message === 'object') {
            console.log("[vapi-webhook] Using wrapped message format");
            actualPayload = bodyObj.message;
        }

        // Debug: Log message keys and type
        const payloadObj = actualPayload as Record<string, unknown>;
        console.log("[vapi-webhook] Message keys:", Object.keys(payloadObj));
        console.log("[vapi-webhook] Message type:", payloadObj.type);
        if (payloadObj.status) {
            console.log("[vapi-webhook] Status:", payloadObj.status);
        }

        // Handle call completion events - bypass strict schema validation
        // Vapi sends both 'end-of-call-report' and 'status-update' with status='ended'
        const isEndOfCallReport = payloadObj.type === "end-of-call-report";
        const isStatusEnded = payloadObj.type === "status-update" && payloadObj.status === "ended";

        if (isEndOfCallReport || isStatusEnded) {
            console.log(`[vapi-webhook] Routing call-ended event (type: ${payloadObj.type}, status: ${payloadObj.status})`);
            const response = await handleCallEnded(actualPayload);
            const latency = Math.round(performance.now() - startTime);
            console.log(`[vapi-webhook] Response latency: ${latency}ms`);
            return createJsonResponse(response, 200, {
                "Server-Timing": `total;dur=${latency}`,
            });
        }

        // Validate webhook payload structure for other event types
        const parseResult = VapiWebhookMessage.safeParse(actualPayload);
        if (!parseResult.success) {
            console.warn("[vapi-webhook] Invalid webhook payload:", JSON.stringify(parseResult.error.format()));
            // Log the actual payload for debugging
            console.warn("[vapi-webhook] Actual payload:", JSON.stringify(actualPayload, null, 2));
            // Still return 200 to acknowledge receipt (Vapi expects this)
            return createJsonResponse({
                success: false,
                message: "Invalid payload structure",
            });
        }

        const message = parseResult.data;
        const eventType = message.type;
        const callId = message.call?.id || "unknown";

        console.log(
            `[vapi-webhook] Event: ${eventType}, CallId: ${callId}`
        );

        // Task 3: Emergency mode check (AC3)
        // Only check for assistant-request events (when a new call comes in)
        if (eventType === "assistant-request") {
            const emergencyConfig = await getEmergencyConfig();
            if (emergencyConfig.enabled) {
                console.log("[vapi-webhook] Emergency mode active - returning fallback");
                const latency = Math.round(performance.now() - startTime);
                console.log(`[vapi-webhook] Response latency: ${latency}ms`);

                return createJsonResponse(
                    createEmergencyModeResponse(emergencyConfig.message),
                    200,
                    { "Server-Timing": `total;dur=${latency}` }
                );
            }
        }

        // Task 4: Event router skeleton (AC1)
        const response = await handleVapiEvent(eventType, body);

        const latency = Math.round(performance.now() - startTime);
        console.log(`[vapi-webhook] Response latency: ${latency}ms`);

        return createJsonResponse(response, 200, {
            "Server-Timing": `total;dur=${latency}`,
        });
    } catch (error) {
        console.error("[vapi-webhook] Error processing request:", error);
        return createErrorResponse("Internal server error", 500);
    }
});

/**
 * Routes Vapi webhook events to appropriate handlers
 * @param eventType - The type of Vapi event
 * @param payload - The full webhook payload
 * @returns Response object for Vapi
 */
async function handleVapiEvent(
    eventType: string,
    payload: unknown
): Promise<Record<string, unknown>> {
    switch (eventType) {
        case "assistant-request":
            // Story 2.2: Caller Identification & Lookup
            return await handleAssistantRequest(payload);

        case "call-started":
            // Log call start, will implement DB write in Story 2.2
            console.log("[vapi-webhook] Call started");
            return { success: true };

        case "call-ended":
            // Story 3.5: Track outbound call completion
            console.log("[vapi-webhook] Call ended");
            return await handleCallEnded(payload);

        case "function-call":
            // Story 2.3: Route function-call to tool handlers (alias for tool-calls)
            return await handleToolCalls(payload);

        case "speech-update":
        case "transcript":
            // Acknowledge transcript updates
            return { success: true };

        case "status-update":
            // Acknowledge status changes
            console.log("[vapi-webhook] Status update received");
            return { success: true };

        case "end-of-call-report":
            // Story 3.5: This is the main event sent by Vapi when call completes
            console.log("[vapi-webhook] End of call report received");
            return await handleCallEnded(payload);

        case "hang":
            // Handle hang event
            console.log("[vapi-webhook] Call hang detected");
            return { success: true };

        case "tool-calls":
            // Story 2.3: Route tool calls to handlers
            return await handleToolCalls(payload);

        default:
            console.log(`[vapi-webhook] Unhandled event type: ${eventType}`);
            return { success: true };
    }
}

/**
 * Handles assistant-request events with caller identification
 * Story 2.2: Caller Identification & Lookup
 * 
 * @param payload - The webhook payload
 * @returns Assistant configuration with personalized or default greeting
 */
async function handleAssistantRequest(
    payload: unknown
): Promise<Record<string, unknown>> {
    // Parse the assistant-request payload
    const parseResult = VapiAssistantRequestPayload.safeParse(payload);

    if (!parseResult.success) {
        console.warn("[assistant-request] Invalid payload, using default config");
        return getDefaultAssistantConfig();
    }

    const { call } = parseResult.data;
    const customerPhone = call.customer?.number;

    // If no phone number, return default config
    if (!customerPhone) {
        console.log("[assistant-request] No customer phone, using default config");
        return getDefaultAssistantConfig();
    }

    // Lookup customer by phone (AC1, AC3)
    const customer = await lookupCustomerByPhone(customerPhone);

    if (customer) {
        // AC1, AC2: Known customer - personalized greeting
        console.log(`[assistant-request] Known customer: ${customer.name}`);
        return getPersonalizedAssistantConfig(customer);
    } else {
        // AC3: Unknown customer - new customer mode
        console.log(`[assistant-request] Unknown customer: ${customerPhone}`);
        return getNewCustomerAssistantConfig();
    }
}

/**
 * Returns default assistant configuration
 * Task 3.1: Updated to include FAQ in systemPrompt (AC1, AC2, AC3, AC4)
 */
function getDefaultAssistantConfig(): Record<string, unknown> {
    return {
        assistant: {
            firstMessage: VAPI_DEFAULTS.ASSISTANT.FIRST_MESSAGE,
            model: {
                provider: VAPI_DEFAULTS.ASSISTANT.MODEL.PROVIDER,
                model: VAPI_DEFAULTS.ASSISTANT.MODEL.MODEL,
                systemPrompt: VAPI_DEFAULTS.PROMPTS.NEW_CUSTOMER_TEMPLATE,
            },
            voice: {
                provider: VAPI_DEFAULTS.ASSISTANT.VOICE.PROVIDER,
                voiceId: VAPI_DEFAULTS.ASSISTANT.VOICE.VOICE_ID,
            },
        },
    };
}

/**
 * Returns personalized assistant configuration for known customers (AC1, AC2)
 */
function getPersonalizedAssistantConfig(customer: CustomerInfo): Record<string, unknown> {
    const vehicleInfo = customer.vehicleModel || "your vehicle";
    const firstName = customer.name.split(" ")[0];

    return {
        assistant: {
            firstMessage: `Hi ${firstName}! Are you calling about your ${vehicleInfo}?`,
            model: {
                provider: VAPI_DEFAULTS.ASSISTANT.MODEL.PROVIDER,
                model: VAPI_DEFAULTS.ASSISTANT.MODEL.MODEL,
                systemPrompt: VAPI_DEFAULTS.PROMPTS.KNOWN_CUSTOMER_TEMPLATE
                    .replace("{{name}}", customer.name)
                    .replace("{{vehicle}}", vehicleInfo)
                    .replace("{{phone}}", customer.phone),
            },
            voice: {
                provider: VAPI_DEFAULTS.ASSISTANT.VOICE.PROVIDER,
                voiceId: VAPI_DEFAULTS.ASSISTANT.VOICE.VOICE_ID,
            },
        },
    };
}

/**
 * Returns assistant configuration for new/unknown customers (AC3)
 * Task 3.3: Updated with FAQ-enabled template (AC1, AC2, AC3, AC4)
 */
function getNewCustomerAssistantConfig(): Record<string, unknown> {
    return {
        assistant: {
            firstMessage: `Hello! Welcome to Ikka Car Showroom. I don't seem to have your details on file. May I have your name please?`,
            model: {
                provider: VAPI_DEFAULTS.ASSISTANT.MODEL.PROVIDER,
                model: VAPI_DEFAULTS.ASSISTANT.MODEL.MODEL,
                systemPrompt: VAPI_DEFAULTS.PROMPTS.NEW_CUSTOMER_TEMPLATE,
            },
            voice: {
                provider: VAPI_DEFAULTS.ASSISTANT.VOICE.PROVIDER,
                voiceId: VAPI_DEFAULTS.ASSISTANT.VOICE.VOICE_ID,
            },
        },
    };
}

/**
 * Handles tool-calls events from Vapi
 * Story 2.3: Slot Query & Availability Logic
 */
async function handleToolCalls(
    payload: unknown
): Promise<Record<string, unknown>> {
    try {
        // Type guard for tool calls payload
        if (
            !payload ||
            typeof payload !== "object" ||
            !('toolCalls' in payload) ||
            !Array.isArray((payload as { toolCalls: unknown }).toolCalls)
        ) {
            console.warn("[tool-calls] Invalid payload structure");
            return { results: [] };
        }

        const toolCalls = (payload as {
            toolCalls: Array<{
                id: string;
                type: string;
                function: { name: string; arguments: string };
            }>
        }).toolCalls;

        const results = [];

        for (const toolCall of toolCalls) {
            const { id, function: func } = toolCall;
            const { name, arguments: argsString } = func;

            console.log(`[tool-calls] Processing: ${name}`);

            try {
                const args = JSON.parse(argsString);

                let result: unknown;
                switch (name) {
                    case "checkAvailability":
                        result = await checkAvailability(args);
                        break;
                    case "createBooking":
                        result = await createBooking(args);
                        break;
                    case "cancelBooking":
                        result = await cancelBooking(args);
                        break;
                    default:
                        console.warn(`[tool-calls] Unknown tool: ${name}`);
                        result = { error: `Unknown tool: ${name}` };
                }

                results.push({
                    toolCallId: id,
                    result: result,
                });
            } catch (error) {
                console.error(`[tool-calls] Error executing ${name}:`, error);
                results.push({
                    toolCallId: id,
                    result: { error: "Tool execution failed" },
                });
            }
        }

        return { results };
    } catch (error) {
        console.error("[tool-calls] Handler error:", error);
        return { results: [] };
    }
}

/**
 * Handles call-ended events
 * Story 3.5: Track outbound call completion
 */
async function handleCallEnded(
    payload: unknown
): Promise<Record<string, unknown>> {
    try {
        // Debug logging to see what Vapi sends
        console.log("[vapi-webhook] handleCallEnded payload:", JSON.stringify(payload, null, 2));

        // Type guard for call-ended payload
        if (
            !payload ||
            typeof payload !== "object" ||
            !("call" in payload)
        ) {
            console.log("[vapi-webhook] No call in payload, skipping");
            return { success: true };
        }

        const payloadObj = payload as {
            call: {
                id?: string;
                metadata?: { campaign_call_id?: string; direction?: string };
                status?: string;
            };
            // Vapi sends endedReason at the message level for end-of-call-report
            endedReason?: string;
            type?: string;
            status?: string;
        };

        const call = payloadObj.call;
        const vapiCallId = call.id;

        console.log(`[vapi-webhook] call.id=${vapiCallId}, call.metadata=${JSON.stringify(call.metadata)}`);

        // Initialize Supabase client early for fallback lookup
        const supabase = getSupabaseClient();

        // First try to get campaign_call_id from metadata
        let campaignCallId = call.metadata?.campaign_call_id;
        let direction = call.metadata?.direction;

        // Fallback: If metadata is empty/missing, lookup by vapi_call_id in database
        if (!campaignCallId && vapiCallId) {
            console.log(`[vapi-webhook] No metadata, looking up by vapi_call_id: ${vapiCallId}`);

            const { data: callRecord, error: lookupError } = await supabase
                .from("campaign_calls")
                .select("id, call_direction")
                .eq("vapi_call_id", vapiCallId)
                .single();

            if (lookupError) {
                console.log(`[vapi-webhook] Lookup failed (may not be outbound): ${lookupError.message}`);
            } else if (callRecord) {
                campaignCallId = callRecord.id;
                direction = callRecord.call_direction;
                console.log(`[vapi-webhook] Found campaign call via vapi_call_id lookup: ${campaignCallId}, direction: ${direction}`);
            }
        }

        // Check if this is an outbound campaign call
        if (!campaignCallId || (direction && direction !== "outbound")) {
            // Not an outbound campaign call, nothing to update
            console.log("[vapi-webhook] Not an outbound campaign call, skipping");
            return { success: true };
        }

        console.log(`[vapi-webhook] Outbound call ended: ${vapiCallId}, campaign_call_id: ${campaignCallId}`);

        // Determine status based on call outcome
        // Vapi sends endedReason at the message level for end-of-call-report
        // For status-update with status="ended", we check the message status
        const endedReason = payloadObj.endedReason;
        const messageStatus = payloadObj.status;
        const messageType = payloadObj.type;

        console.log(`[vapi-webhook] type=${messageType}, status=${messageStatus}, endedReason=${endedReason}`);

        // Determine if the call was successful or failed
        // Success reasons include: customer-ended-call, assistant-ended-call, assistant-said-end-call-phrase, etc.
        // Failure reasons include: customer-did-not-answer, customer-busy, exceeded-max-duration, any error
        let callStatus: "completed" | "failed" = "completed";

        if (endedReason) {
            const failureReasons = [
                "customer-did-not-answer",
                "customer-busy",
                "exceeded-max-duration",
                "manually-canceled",
                "assistant-request-failed",
                "assistant-not-found",
                "phone-call-provider-closed-websocket",
                "twilio-failed-to-connect-call",
                "vonage-rejected",
            ];

            // Check if ended reason contains "error" or is in our failure list
            if (
                endedReason.includes("error") ||
                failureReasons.includes(endedReason)
            ) {
                callStatus = "failed";
            }
        } else if (messageType === "status-update" && messageStatus === "ended") {
            // If we only got a status-update with status=ended and no reason, assume completed
            callStatus = "completed";
        }

        console.log(`[vapi-webhook] Determined call status: ${callStatus}`);

        const { error } = await supabase
            .from("campaign_calls")
            .update({ call_status: callStatus })
            .eq("id", campaignCallId);

        if (error) {
            console.error("[vapi-webhook] Failed to update campaign_call:", error.message);
        } else {
            console.log(`[vapi-webhook] Successfully updated campaign_call ${campaignCallId} to ${callStatus}`);

            // Trigger next call in queue (Story 3.5 Fix)
            const supabaseUrl = Deno.env.get("SUPABASE_URL");
            // Use SERVICE_ROLE_JWT for internal Edge Function calls (JWT format required for auth)
            const serviceRoleJwt = Deno.env.get("SERVICE_ROLE_JWT") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

            // Extract campaign_id from the call record (we need to fetch it first, or just query campaign_calls)
            // Ideally we should have passed campaign_id in metadata too, but we can look it up
            const { data: callData } = await supabase
                .from("campaign_calls")
                .select("campaign_id")
                .eq("id", campaignCallId)
                .single();

            if (callData?.campaign_id) {
                console.log(`[vapi-webhook] Triggering next call for campaign: ${callData.campaign_id}`);
                fetch(`${supabaseUrl}/functions/v1/process-campaign-queue`, {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${serviceRoleJwt}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ campaign_id: callData.campaign_id })
                }).catch(err => console.error("Failed to trigger next call:", err));
            }
        }

        return { success: true };
    } catch (error) {
        console.error("[vapi-webhook] handleCallEnded error:", error);
        return { success: true };
    }
}

