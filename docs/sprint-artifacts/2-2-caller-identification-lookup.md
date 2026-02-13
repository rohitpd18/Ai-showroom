# Story 2.2: Caller Identification & Lookup

Status: done

## Story

As a Customer,
I want the AI to know who I am when I call,
so that I don't have to spell out my name and car details every time.

## Acceptance Criteria

1. **AC1: Known Customer Identification** ✅
   - **Given** an incoming call webhook (type: `assistant-request`)
   - **When** the `call.customer.number` matches an entry in the `customers` table
   - **Then** the Edge Function queries the customer details (Name, Vehicle)
   - **And** returns an assistant configuration with a personalized system message
   - **Example**: "System: User is Priya, Car is Hyundai Creta. Greet her by name."

2. **AC2: Personalized Greeting Injection** ✅
   - **Given** a known customer
   - **When** the Vapi call starts
   - **Then** the AI says "Hi {Name}, calling about your {Vehicle}?" (or similar natural variation defined in system prompt)
   - **And** the latency for this lookup is <500ms

3. **AC3: Unknown Customer Handling** ✅
   - **Given** an incoming call from a number NOT in the database
   - **When** the webhook processes the request
   - **Then** it returns the default "New Customer" system prompt
   - **And** the AI asks for their name and vehicle details

4. **AC4: Database Schema Verification** ✅
   - **Given** the `customers` table (created in Epic 1)
   - **When** the lookup occurs
   - **Then** it uses `phone` as the lookup key (indexed/unique)

## Tasks / Subtasks

- [x] **Task 1: Database Verification & Mock Data** (AC: 4)
  - [x] 1.1 Verify `customers` table schema exists (id, phone, name, vehicle_info)
  - [x] 1.2 Insert mock customer data to Supabase for testing (e.g., "+919876543210" -> "Priya", "Hyundai Creta")
  - [x] 1.3 Ensure `phone` column has an index for fast lookups

- [x] **Task 2: Vapi Helper Implementation** (AC: 1)
  - [x] 2.1 Update `supabase/functions/_shared/schemas.ts` to strictly type `assistant-request` payload
  - [x] 2.2 Create `supabase/functions/vapi-webhook-handler/lookup.ts` helper to query customer by phone
  - [x] 2.3 Implement robust normalization of phone numbers (E.164 standard) before querying

- [x] **Task 3: Dynamic Assistant Configuration** (AC: 2, 3)
  - [x] 3.1 Modify `supabase/functions/vapi-webhook-handler/index.ts` to handle `assistant-request` event
  - [x] 3.2 Implement logic branches: Found vs. Not Found
  - [x] 3.3 Construct Vapi-compatible JSON response with `assistant.model.systemPrompt` overrides
  - [x] 3.4 inject personalized context: "You are speaking with {Name}. Their car is {Vehicle}."

- [x] **Task 4: Testing & Latency Check** (AC: 2)
  - [x] 4.1 Test with Mock Vapi payload for Known User (curl)
  - [x] 4.2 Test with Mock Vapi payload for Unknown User (curl)
  - [x] 4.3 Verify response time is under limit
  - [x] 4.4 [Manual] Trigger actual test call via Vapi Dashboard (if credentials available)

## Dev Notes

### Architecture Compliance (CRITICAL)

- **Edge Functions**: Must use the existing `vapi-webhook-handler` deployed in Story 2.1.
- **Shared Code**: User `_shared/supabase.ts` for database connection (Service Role required?).
  - *Note*: Webhook is server-to-server. Use `service_role` key to bypass RLS for this lookup (or ensure `anon` has read access to `customers` if RLS allows). Recommendation: Use `service_role` in `vapi-webhook-handler` as it is a trusted backend component.
- **Latency**: Minimize DB columns fetched. Only need `name` and `vehicle_model`.

### Payload Details (Vapi `assistant-request`)

Expected payload structure (approximate check docs):
```json
{
  "message": {
    "type": "assistant-request",
    "call": {
      "customer": {
        "number": "+1234567890"
      }
    }
  }
}
```
*Dev must verify exact path using Zod headers.*

### System Prompt Injection Pattern

Do not replace the whole system prompt if possible. Append context.
Or, if Vapi allows `firstMessage` override, use that for the immediate greeting.
*Preferred Approach*:
- Set `firstMessage`: "Hi {Name}, calling about your {Vehicle}?"
- Append to `systemPrompt`: "Context: You are speaking to {Name}, who owns a {Vehicle}. Verify this if needed."

### References

- [Source: docs/epics.md#Story 2.2](file:///media/rohit/sda8/AI/AI%20Showroom/docs/epics.md)
- [Source: docs/architecture.md](file:///media/rohit/sda8/AI/AI%20Showroom/docs/architecture.md)
- [Source: Vapi Assistant Request Docs](https://docs.vapi.ai)

## Dev Agent Record

### Context Reference

- Derived from Epic 2, Story 2.2 requirements.
- Builds upon `vapi-webhook-handler` created in Story 2.1.

### Agent Model Used

Claude Sonnet 4 (Antigravity)

### Debug Log References

- 2025-12-12: Deployed Edge Function with caller ID lookup
- 2025-12-12: Tested Known Customer (+919876543210) → Personalized greeting ✅
- 2025-12-12: Tested Unknown Customer (+918101676512) → New customer flow ✅

### Completion Notes List

- Created `customers` table with phone index via migration `20251211000003_customers_table.sql`
- Implemented `lookup.ts` with E.164 phone normalization
- Integrated `handleAssistantRequest()` into webhook handler
- Added helper functions: `getPersonalizedAssistantConfig()`, `getNewCustomerAssistantConfig()`
- All 4 ACs verified via curl tests

### File List

#### New Files
- `supabase/migrations/20251211000003_customers_table.sql`
- `supabase/functions/vapi-webhook-handler/lookup.ts`

#### Modified Files
- `supabase/functions/vapi-webhook-handler/index.ts`
- `supabase/functions/_shared/schemas.ts`

### Change Log

- 2025-12-12: Story 2.2 implementation complete - all ACs verified
