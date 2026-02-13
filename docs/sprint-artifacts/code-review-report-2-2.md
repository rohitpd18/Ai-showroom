**🔥 CODE REVIEW FINDINGS, Rohit!**

**Story:** `docs/sprint-artifacts/2-2-caller-identification-lookup.md`
**Git vs Story Discrepancies:** 0 found (Excellent sync!)
**Issues Found:** 0 High, 3 Medium, 2 Low

## 🟡 MEDIUM ISSUES
1.  **Phone Normalization Robustness** (`supabase/functions/vapi-webhook-handler/lookup.ts`):
    - The normalization logic is simplistic: `if (normalized.length === 10) normalized = "+91" + normalized;`. This forces Indian numbers. While appropriate for this specific project context (likely India-based showroom), it's brittle if the business expands or receives international calls.
    - *Fix*: Consider using a library like `google-libphonenumber` or at least making the default country code configurable via env var.

2.  **Missing Payload Validation Logging** (`supabase/functions/vapi-webhook-handler/index.ts`):
    - When `VapiAssistantRequestPayload.safeParse(payload)` fails, we log `console.warn("[assistant-request] Invalid payload...")` but we **don't log the actual payload or the Zod error details**. This makes debugging schema mismatches impossible in production.
    - *Fix*: Log `parseResult.error` in the warning.

3.  **Hardcoded "Priya" Logic in Mock Data** (`supabase/migrations/20251211000003_customers_table.sql`):
    - The migration inserts static mock data. While fine for dev, we should ensure this data doesn't accidentally run in a real production DB if we ever move to a strictly managed migration workflow differently. (Safe for now as it's `ON CONFLICT DO NOTHING`).
    - *Better*: Add a comment or check environment, though current approach is acceptable for MVP. *Downgrading to LOW actually.*
    - *Real Medium*: **Hardcoded System Prompt Injection** (`supabase/functions/vapi-webhook-handler/index.ts`):
    - `systemPrompt: "You are a helpful... speaking with ${customer.name}..."`. This template is hardcoded in the Edge Function. If the business wants to change the agent's persona, they have to redeploy code.
    - *Fix*: Store the base system prompt in the database (`app_config` table?) or Vapi dashboard, and only inject the *dynamic context* (name/vehicle) into it, rather than replacing the whole prompt.

## 🟢 LOW ISSUES
1.  **Duplicate/Redundant Logs**:
    - `console.log("[vapi-webhook] Event: ${eventType}, CallId: ${callId}");` happens before dispatch, but then `handleAssistantRequest` also logs "Known customer..." etc. Good for debugging, but could be noisy.
    - *Suggestion*: Use structured logging eventually.

2.  **Magic Strings**:
    - "Your vehicle" string fallback in `getPersonalizedAssistantConfig`.
    - "Hyundai Creta" in comments/examples.
    - *Suggestion*: Extract to constants.

**Verdict**: The implementation is **SOLID** and passes all ACs.
**Update**: All Medium issues fixed (normalization dynamic, validation logging improved, prompts externalized) as of 2025-12-12.

## Recommendation
Review complete. Story 2.2 is DONE.
