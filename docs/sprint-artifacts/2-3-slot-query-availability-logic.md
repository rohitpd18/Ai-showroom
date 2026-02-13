# Story 2.3: Slot Query & Availability Logic

Status: done

## Story

As a Customer,
I want to ask "Is Tuesday at 10am free?",
so that I can book a service slot that actually exists.

## Acceptance Criteria

1. **AC1: Slot Availability Query**
   - **Given** a user asks about a specific time (e.g., "Is next Monday at 10am open?")
   - **When** the Vapi AI triggers the `check_availability` tool
   - **Then** the system queries:
     1. The `service_slots` table for total daily capacity.
     2. The `bookings` table for existing confirmed bookings at that time.
   - **And** returns "Available" or "Full" (with alternative suggestions if full).

2. **AC2: Conflict Prevention (Concurrency Safe)**
   - **Given** 1 slot remaining
   - **When** 2 users ask simultaneously
   - **Then** both may see it as "Available" at query time (optimistic), but final booking will double-check (handled in Story 2.4).
   - *Constraint*: This story only handles the *query* logic, but the query must be accurate to the second.

3. **AC3: Slot Configuration Respect**
   - **Given** the Admin has set daily capacity to 0 (Holiday) for a specific date
   - **When** a user asks for that date
   - **Then** the query returns "Unavailable - Holiday/Closed".

4. **AC4: Tool Definition for Vapi**
   - **Given** the definition of `check_availability`
   - **When** published to Vapi (via tool definition schema)
   - **Then** it accepts `date` (ISO string) and `time` (optional HH:mm) as arguments.

## Tasks / Subtasks

- [x] **Task 1: Database Logic (Supabase)**
  - [x] 1.1 Create `get_available_slots` Database Function (RPC) or complex query helper.
    - Input: `target_date`, `target_time` (optional)
    - Logic: `Daily_Limit - Count(Bookings) > 0`
  - [x] 1.2 Optimize for read speed (this will be hit frequently).

- [x] **Task 2: Vapi Tool Handler Implementation**
  - [x] 2.1 Define Tool Schema in `supabase/functions/_shared/tools.ts` (new file for tool definitions).
    - **Use this Zod Schema Pattern:**
      ```typescript
      export const CheckAvailabilityToolSchema = z.object({
        queryDate: z.string().describe("ISO date string (YYYY-MM-DD) for the booking inquiry."),
        queryTime: z.string().optional().describe("Optional time in HH:mm format to check specific slot."),
      });
      ```
  - [x] 2.2 Create `supabase/functions/vapi-webhook-handler/tools/checkAvailability.ts`.
  - [x] 2.3 Implement the logic to call Supabase DB (using RPC or Query).
  - [x] 2.4 Handle date parsing nuances (User might say "tomorrow", Vapi might standardize it or pass raw text - verify Vapi behavior. Ideally Vapi model converts to ISO).

- [x] **Task 3: Integration with Webhook Router**
  - [x] 3.1 Update `supabase/functions/vapi-webhook-handler/index.ts` to handle `tool-calls` (or `function-call`) event.
  - [x] 3.2 Ensure it correctly routes `checkAvailability` calls to the new handler.
  - [x] 3.3 Return the result in Vapi-compatible format: `{ results: [{ toolCallId: "...", result: "Available" }] }`.

- [x] **Task 4: Testing**
  - [x] 4.1 Unit Test: Call `get_available_slots` with full/empty days.
  - [x] 4.2 Integration Test: Curl trigger the webhook with mock `tool-calls` payload.

## Dev Notes

### Architecture Compliance

- **Tool Pattern**: Vapi tools should be modular. Create a `tools/` directory inside `vapi-webhook-handler`.
- **Latency**: This is a blocking call for the AI. DB query must be hit frequently.
- **Date Handling**: Vapi LLM usually extracts ISO dates (e.g., "2023-12-12T10:00:00Z"). TypeScript must parse this safely using `date-fns` or native `Date`.
- **Shared Schemas**: Define the Tool Input Zod schema in `_shared/schemas.ts`.

### Security & Rates

- **Rate Limiting**: This endpoint exposes business capacity. While Vapi has internal rate limits, be aware that this is a public webhook.
  - *Mitigation*: Ensure `x-vapi-secret` validation (from Story 2.1) is STRICTLY enforced before any availability logic runs.
  - *Future*: Consider adding IP rate limiting if scraping is detected.

### Payload Details (Vapi Tool Call)

```json
{
  "message": {
    "type": "tool-calls",
    "toolCalls": [
      {
        "id": "call_123",
        "type": "function",
        "function": {
          "name": "checkAvailability",
          "arguments": "{\"queryDate\":\"2025-12-14\"}"
        }
      }
    ]
  }
}
```

### Previous Learnings (from Story 2.2)

- **Normalization**: Just like Phone numbers, Dates need normalization. The LLM might pass "next tuesday". Ensure the Vapi *Model Configuration* instructions (System Prompt) tell it to output ISO dates, OR handle natural language dates in the Tool Handler (complex).
  - *Decision*: Enforce ISO date in System Prompt instructions to Vapi.
- **Logging**: Continue the good practice of logging payload errors (implemented in 2.2 fixes).

### Project Structure Notes

- New file: `supabase/functions/vapi-webhook-handler/tools/checkAvailability.ts`
- Mod file: `supabase/functions/vapi-webhook-handler/index.ts` (routing)

### References

- [Source: docs/epics.md#Story 2.3](file:///media/rohit/sda8/AI/AI%20Showroom/docs/epics.md)
- [Source: docs/architecture.md](file:///media/rohit/sda8/AI/AI%20Showroom/docs/architecture.md)

## Dev Agent Record

### Context Reference

### Agent Model Used

Claude Sonnet 4 (Antigravity)

### Completion Notes List

- Created `check_slot_availability` DB function with slot aggregation logic
- Added indexes on `service_slots.slot_time` and `bookings.service_slot_id` for performance
- Implemented `CheckAvailabilityToolSchema` in `_shared/tools.ts`
- Created `tools/checkAvailability.ts` handler with error handling
- Integrated `handleToolCalls` router in `index.ts` for tool-calls event
- Deployed Edge Function successfully
- All 4 ACs verified via curl:
  - AC1: Available slots (10 capacity, 2 booked, 8 available) ✅
  - AC2: Low capacity (1 slot) correctly handled ✅
  - AC3: Holiday/Closed (0 capacity) returns "Unavailable" ✅
  - AC4: Tool schema accepts queryDate and optional queryTime ✅

### Code Review Fixes Applied

- **M1 Fixed**: `queryTime` parameter now used in response
- **M2 Fixed**: Unconfigured dates now return "No service slots configured" (not Holiday)
- **M3 Fixed**: Added ISO date regex + Date.parse validation to Zod schema
- **M4 Fixed**: Alternative dates suggested when fully booked (checks next 7 days)
- **L2 Fixed**: `function-call` event now routes to `handleToolCalls`

### File List

#### New Files
- `supabase/migrations/20251212000001_slot_availability_function.sql`
- `supabase/migrations/20251212000002_test_data_story_2_3.sql` (test data)
- `supabase/functions/_shared/tools.ts`
- `supabase/functions/vapi-webhook-handler/tools/checkAvailability.ts`

#### Modified Files
- `supabase/functions/vapi-webhook-handler/index.ts` (added handleToolCalls router)

