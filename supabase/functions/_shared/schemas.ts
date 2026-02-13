/**
 * Zod schemas for Vapi webhook payload validation
 * @see https://docs.vapi.ai/server-url
 */

import { z } from "npm:zod@3";
import { VAPI_DEFAULTS } from "./constants.ts";

/**
 * Vapi webhook event types
 */
export const VapiEventType = z.enum([
    "assistant-request",
    "call-started",
    "call-ended",
    "end-of-call-report",
    "function-call",
    "speech-update",
    "status-update",
    "transcript",
    "hang",
    "tool-calls",
]);

export type VapiEventType = z.infer<typeof VapiEventType>;

/**
 * Base webhook message structure
 */
export const VapiWebhookMessage = z.object({
    type: VapiEventType,
    call: z
        .object({
            id: z.string(),
            orgId: z.string().optional(),
            createdAt: z.string().optional(),
            startedAt: z.string().optional(),
            endedAt: z.string().optional(),
            type: z.enum(["inboundPhoneCall", "outboundPhoneCall", "webCall"]).optional(),
            status: z.string().optional(),
            customer: z
                .object({
                    number: z.string().optional(),
                    name: z.string().optional(),
                })
                .optional(),
        })
        .optional(),
    timestamp: z.string().optional(),
});

export type VapiWebhookMessage = z.infer<typeof VapiWebhookMessage>;

/**
 * Function call payload from Vapi
 */
export const VapiFunctionCallPayload = z.object({
    type: z.literal("function-call"),
    functionCall: z.object({
        name: z.string(),
        parameters: z.record(z.unknown()),
    }),
    call: z.object({
        id: z.string(),
    }),
});

export type VapiFunctionCallPayload = z.infer<typeof VapiFunctionCallPayload>;

/**
 * Assistant request payload - when Vapi needs assistant config
 */
export const VapiAssistantRequestPayload = z.object({
    type: z.literal("assistant-request"),
    call: z.object({
        id: z.string(),
        customer: z
            .object({
                number: z.string().optional(),
            })
            .optional(),
    }),
});

export type VapiAssistantRequestPayload = z.infer<typeof VapiAssistantRequestPayload>;

/**
 * Response structure for function calls
 */
export const VapiFunctionCallResponse = z.object({
    result: z.unknown(),
});

/**
 * Response structure for assistant requests
 */
export const VapiAssistantResponse = z.object({
    assistant: z.object({
        firstMessage: z.string().optional(),
        model: z.object({
            provider: z.string(),
            model: z.string(),
            systemPrompt: z.string().optional(),
        }),
        voice: z
            .object({
                provider: z.string(),
                voiceId: z.string(),
            })
            .optional(),
    }),
});

/**
 * Emergency mode fallback assistant response
 */
/**
 * Emergency mode fallback assistant response
 * @param customMessage - Optional custom message to override default
 */
export function createEmergencyModeResponse(customMessage?: string) {
    return {
        assistant: {
            firstMessage: customMessage || VAPI_DEFAULTS.EMERGENCY.DEFAULT_MESSAGE,
            model: {
                provider: VAPI_DEFAULTS.ASSISTANT.MODEL.PROVIDER,
                model: VAPI_DEFAULTS.ASSISTANT.MODEL.MODEL,
            },
        },
    };
}
