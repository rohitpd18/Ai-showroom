/**
 * CORS Configuration for Supabase Edge Functions
 * Used by vapi-webhook-handler and other functions that need cross-origin access
 */

export const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type, x-vapi-secret",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/**
 * Creates a preflight response for OPTIONS requests
 */
export function createCorsResponse(): Response {
    return new Response(null, {
        status: 204,
        headers: corsHeaders,
    });
}

/**
 * Creates a JSON response with CORS headers
 */
export function createJsonResponse(
    data: unknown,
    status = 200,
    headers: Record<string, string> = {}
): Response {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            ...corsHeaders,
            ...headers,
            "Content-Type": "application/json",
        },
    });
}

/**
 * Creates an error response with CORS headers
 */
export function createErrorResponse(
    message: string,
    status = 400
): Response {
    return createJsonResponse({ error: message }, status);
}
