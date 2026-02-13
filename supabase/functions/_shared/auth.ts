/**
 * Authentication utilities for Supabase Edge Functions
 * Handles Vapi webhook secret validation and audit logging
 */

/**
 * Validates the x-vapi-secret header against the configured secret
 * @param request - Incoming HTTP request
 * @returns boolean indicating if the secret is valid
 */
export function validateVapiSecret(request: Request): boolean {
    // Vapi sends the secret in X-Vapi-Signature header
    const secret = request.headers.get("x-vapi-signature") || request.headers.get("x-vapi-secret");
    const expectedSecret = Deno.env.get("VAPI_WEBHOOK_SECRET");

    if (!expectedSecret) {
        console.error("[auth] VAPI_WEBHOOK_SECRET not configured");
        return false;
    }

    if (!secret) {
        // Log all headers for debugging
        console.log("[auth] Available headers:", [...request.headers.keys()]);
        logSecurityEvent(request, "missing_secret");
        return false;
    }

    const isValid = secret === expectedSecret;

    if (!isValid) {
        console.log("[auth] Secret mismatch - received:", secret?.substring(0, 10) + "...");
        logSecurityEvent(request, "invalid_secret");
    }

    return isValid;
}

/**
 * Logs security-related events for audit trail
 * @param request - Incoming HTTP request
 * @param eventType - Type of security event
 */
function logSecurityEvent(
    request: Request,
    eventType: "missing_secret" | "invalid_secret"
): void {
    const logData = {
        timestamp: new Date().toISOString(),
        event: eventType,
        ip: request.headers.get("x-forwarded-for") || "unknown",
        userAgent: request.headers.get("user-agent") || "unknown",
        url: request.url,
        method: request.method,
    };

    console.warn(`[security-audit] ${JSON.stringify(logData)}`);
}
