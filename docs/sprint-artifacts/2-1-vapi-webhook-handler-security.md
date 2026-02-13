# Story 2.1: Vapi Webhook Handler & Security

Status: Done

## Story

As a Developer (System),
I want a secure Edge Function to handle Vapi.ai webhooks,
so that voice calls can trigger backend logic with <500ms latency.

## Acceptance Criteria

1. **AC1: Valid Webhook Handling**
   - **Given** a POST request from Vapi.ai
   - **When** the request arrives at `/functions/vapi-webhook-handler`
   - **Then** the function validates the `x-vapi-secret` header
   - **And** returns a 200 OK response structure expected by Vapi

2. **AC2: Security Rejection**
   - **Given** an invalid or missing secret header
   - **When** a request arrives
   - **Then** the function returns 401 Unauthorized
   - **And** logs the failed attempt for audit

3. **AC3: Emergency Mode Respect**
   - **Given** Emergency Mode is ON (`app_config.emergency_mode = true`)
   - **When** the Vapi webhook hits the API
   - **Then** the API returns a "Service Unavailable" response OR fallback context
   - **And** does NOT process the call logic

4. **AC4: Latency Requirement**
   - **Given** any valid webhook request
   - **When** the Edge Function processes it
   - **Then** response time is <500ms (excluding external DB queries)

5. **AC5: CORS Configuration**
   - **Given** an OPTIONS preflight request
   - **When** received by the Edge Function
   - **Then** correct CORS headers are returned for Vapi.ai access

## Tasks / Subtasks

- [x] **Task 1: Create Edge Function Structure** (AC: 1, 4, 5)
  - [x] 1.1 Create `supabase/functions/vapi-webhook-handler/index.ts` with Deno.serve()
  - [x] 1.2 Add CORS headers handling for OPTIONS preflight
  - [x] 1.3 Implement JSON response builder with proper Content-Type

- [x] **Task 2: Security Middleware** (AC: 1, 2)
  - [x] 2.1 Create `supabase/functions/_shared/auth.ts` for secret validation helper
  - [x] 2.2 Implement `x-vapi-secret` header extraction and validation
  - [x] 2.3 Return 401 with proper error body on invalid/missing secret
  - [x] 2.4 Add logging for security audit trail

- [x] **Task 3: Emergency Mode Check** (AC: 3)
  - [x] 3.1 Create Supabase client in Edge Function using service role key
  - [x] 3.2 Query `app_config` table for `emergency_mode` setting
  - [x] 3.3 Return fallback response when emergency mode is active
  - [x] 3.4 Ensure fallback response is Vapi-compatible (200 OK with context)
  - [x] 3.5 [Review Fix] Support dynamic emergency message from DB and use shared constants

- [x] **Task 4: Event Router Skeleton** (AC: 1)
  - [x] 4.1 Parse incoming webhook JSON payload
  - [x] 4.2 Extract event `type` from payload
  - [x] 4.3 Create switch/case skeleton for event types: `call-started`, `call-ended`, `function-call`, `speech-update`, `assistant-request`
  - [x] 4.4 Return appropriate 200 OK response structure for each event type

- [x] **Task 5: Environment Configuration** (AC: 1, 2)
  - [x] 5.1 Add `VAPI_WEBHOOK_SECRET` to Supabase Edge Function secrets
  - [x] 5.2 Document required environment variables in README
  - [x] 5.3 Verify Supabase project URL and service role key are available via `Deno.env.get()`

- [x] **Task 6: Shared Utilities** (AC: 1, 3)
  - [x] 6.1 Create `supabase/functions/_shared/supabase.ts` for Supabase client factory
  - [x] 6.2 Create `supabase/functions/_shared/cors.ts` for CORS header constants
  - [x] 6.3 Create Zod schemas in `supabase/functions/_shared/schemas.ts` for webhook payload validation

## Dev Notes

### Architecture Compliance (CRITICAL)

Per [architecture.md](file:///media/rohit/sda8/AI/AI%20Showroom/docs/architecture.md):
- **Voice Webhooks MUST use Supabase Edge Functions** (Deno runtime) for <300ms response time
- Edge Functions are the ONLY acceptable location for Vapi webhooks (NOT Next.js API routes)
- Service Role Key used in Edge Functions; Anon Key for Dashboard
- Database-as-Event-Bus pattern: Vapi writes to DB → Realtime → Dashboard

### Vapi Webhook Security Patterns

Per latest Vapi.ai documentation (Dec 2024):
1. **Bearer Token via `x-vapi-secret`**: Configure in Vapi dashboard with credential ID
2. **HMAC Signature via `x-vapi-signature`**: Use `crypto.createHmac('sha256', secret)` for verification
3. **Recommended Approach**: Use Bearer Token with custom header `X-Vapi-Secret` (simpler, lower latency)

```typescript
// Security validation pattern
function validateVapiSecret(request: Request): boolean {
  const secret = request.headers.get('x-vapi-secret');
  return secret === Deno.env.get('VAPI_WEBHOOK_SECRET');
}
```

### Vapi Webhook Event Types

Handle these event types in the webhook:
| Event | Description | Response Required |
|-------|-------------|-------------------|
| `assistant-request` | Vapi requests assistant config | Return assistant object |
| `call-started` | Call initiated | Acknowledge (200 OK) |
| `call-ended` | Call terminated | Acknowledge (200 OK) |
| `function-call` | AI requests tool execution | Return `{ result: ... }` |
| `speech-update` | Transcript update | Acknowledge (200 OK) |
| `status-update` | Call status change | Acknowledge (200 OK) |

### Emergency Mode Fallback Response

When emergency mode is active, return Vapi-compatible fallback:
```json
{
  "assistant": {
    "firstMessage": "I apologize, but our service is temporarily unavailable. Please call back later or contact our team directly.",
    "model": {
      "provider": "openai",
      "model": "gpt-4o-mini"
    }
  }
}
```

### Project Structure Notes

Files to create/modify:
```
supabase/
├── functions/
│   ├── vapi-webhook-handler/
│   │   └── index.ts           # [NEW] Main webhook handler
│   └── _shared/
│       ├── auth.ts            # [NEW] Security validation helpers
│       ├── cors.ts            # [NEW] CORS headers constants
│       ├── schemas.ts         # [NEW] Zod validation schemas
│       └── supabase.ts        # [NEW] Supabase client factory
└── config.toml                # [VERIFY] Edge function config
```

### Database Dependencies

Tables accessed by this story:
- `app_config` - Check `emergency_mode` setting
- No other tables accessed in Story 2.1 (Stories 2.2-2.4 will access `customers`, `bookings`, `service_slots`)

### Existing Code Patterns (from Epic 1)

Per [epic-1-retrospective.md](file:///media/rohit/sda8/AI/AI%20Showroom/docs/sprint-artifacts/epic-1-retrospective.md):
- Server Actions pattern: `{ error: string } | { success: true }`
- Zod validation on server-side for security
- Check Zod v4 API (no `required_error` option)

### Environment Variables Required

| Variable | Purpose | Location |
|----------|---------|----------|
| `VAPI_WEBHOOK_SECRET` | Validate incoming webhooks | Supabase Secrets |
| `SUPABASE_URL` | Database access | Auto-injected |
| `SUPABASE_SERVICE_ROLE_KEY` | Bypass RLS for config check | Auto-injected |

### Testing Strategy

1. **Local Development**: Use `supabase functions serve` with `--env-file`
2. **Webhook Testing**: Use `vapi listen` CLI with ngrok tunnel
3. **Security Testing**: Test with invalid/missing `x-vapi-secret` header
4. **Latency Measurement**: Log timestamps at entry and response

### References

- [Source: docs/architecture.md#API & Communication Patterns](file:///media/rohit/sda8/AI/AI%20Showroom/docs/architecture.md)
- [Source: docs/epics.md#Story 2.1](file:///media/rohit/sda8/AI/AI%20Showroom/docs/epics.md)
- [Source: docs/prd.md#FR1 Voice Latency](file:///media/rohit/sda8/AI/AI%20Showroom/docs/prd.md)
- [Source: Vapi.ai Docs - Server Authentication](https://docs.vapi.ai/server-url/server-authentication)
- [Source: Supabase Edge Functions - CORS](https://supabase.com/docs/guides/functions/troubleshooting)

## Dev Agent Record

### Context Reference

This story drafted via BMAD create-story workflow with comprehensive artifact analysis.
Epic 1 retrospective learnings incorporated.

### Agent Model Used

Claude claude-sonnet-4-20250514 (Gemini CLI)

### Debug Log References

- Deployed vapi-webhook-handler Edge Function successfully
- Tested valid webhook handling → 200 OK with assistant config (AC1 ✓)
- Tested invalid/missing secret → 401 Unauthorized (AC2 ✓)
- Tested OPTIONS preflight → 204 with CORS headers (AC5 ✓)
- Emergency mode check integrated, queries app_config table (AC3 ✓)
- Latency logging implemented with performance.now() (AC4 ✓)

### Completion Notes List

- Created complete Edge Function structure with Deno.serve()
- Implemented x-vapi-secret header validation with audit logging
- Added emergency mode check querying app_config table
- Built event router skeleton handling: assistant-request, call-started, call-ended, function-call, speech-update, status-update, transcript, hang, tool-calls
- Created shared utilities: cors.ts, auth.ts, supabase.ts, schemas.ts
- Added Zod schemas for type-safe webhook payload validation
- Set VAPI_WEBHOOK_SECRET in Supabase secrets
- Created comprehensive README documentation

### File List

#### New Files
- `supabase/functions/vapi-webhook-handler/index.ts` - Main webhook handler
- `supabase/functions/_shared/auth.ts` - Security validation helpers
- `supabase/functions/_shared/cors.ts` - CORS headers and response helpers
- `supabase/functions/_shared/supabase.ts` - Supabase client factory
- `supabase/functions/_shared/schemas.ts` - Zod validation schemas
- `supabase/functions/_shared/constants.ts` - Shared configuration constants
- `supabase/functions/README.md` - Edge Functions documentation

### Code Review Fixes (2025-12-11)

- **Fixed Medium Issue**: Dynamic emergency message support via `getEmergencyConfig` (was hardcoded)
- **Fixed Low Issue**: Extracted Vapi constants to `_shared/constants.ts` (Rachel voice, models)
- **Fixed Low Issue**: Added `Server-Timing` header for programmatic latency monitoring

### Change Log

- 2025-12-11: Implemented all 6 tasks for Story 2.1 - Vapi Webhook Handler & Security
- 2025-12-11: Deployed Edge Function to Supabase production
- 2025-12-11: Set VAPI_WEBHOOK_SECRET in Supabase secrets
- 2025-12-11: Verified AC1, AC2, AC5 via curl tests; AC3, AC4 implemented and ready

---

**Story Status:** Ready for Review  
**Prerequisites:** Epic 1 complete (authentication, database schema, emergency mode config)  
**Blocks:** Story 2.2 (Caller Identification - needs webhook handler foundation)
