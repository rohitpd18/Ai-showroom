# Story 3.5: Outbound Campaign Manager

Status: ready-for-dev

## Story

As a Service Manager,
I want to trigger outbound calls to a list of customers,
so that I can fill up empty service slots and drive business volume.

## Acceptance Criteria

1. **AC1: Campaign Customer Selection**
   - **Given** the Outbound Campaign page at `/outbound`
   - **When** I upload a CSV with customer phone numbers OR select from existing customers
   - **Then** the system validates phone numbers are E.164 format (+91XXXXXXXXXX)
   - **And** displays a preview table showing customers queued for outbound calls

2. **AC2: Slot Availability Check Before Campaign Start**
   - **Given** a campaign is ready to start
   - **When** I click "Start Campaign"
   - **Then** the system queries available service slots
   - **And** verifies concurrent call limit (max 5) is not exceeded
   - **And** prevents campaign start if available capacity is 0
   - **And** shows error toast "No available slots - campaign cannot start"

3. **AC3: Outbound Call Triggering via Vapi**
   - **Given** a campaign is started with available slots
   - **When** the campaign executes
   - **Then** the system triggers Vapi outbound calls sequentially (2-3s delay)
   - **And** each call is logged with status: Queued → Ringing → Completed/Failed
   - **And** the campaign progress is shown in real-time with waveform indicators

4. **AC4: Auto-Stop on Zero Capacity**
   - **Given** outbound calls are in progress
   - **When** available slot capacity reaches 0
   - **Then** the system automatically pauses the campaign
   - **And** shows banner "Campaign paused - slots full"
   - **And** queued calls remain in queue (not discarded)

5. **AC5: Campaign Status Dashboard**
   - **Given** the Outbound Campaign page
   - **When** campaigns are running or completed
   - **Then** I see campaign cards with summary stats:
     - Total calls: X | Completed: Y | Booked: Z | Failed: N
   - **And** I can pause/resume active campaigns via buttons or keyboard (P/R)

6. **AC6: Custom Context Instructions**
   - **Given** the campaign setup form
   - **When** I input custom context (e.g., "Mention 20% discount")
   - **Then** the custom context is passed to Vapi systemPrompt
   - **And** the AI follows the custom script during outbound calls

7. **AC7: Emergency Mode Integration**
   - **Given** Emergency Mode is active in `app_config`
   - **When** user attempts to start a campaign
   - **Then** the system blocks campaign start
   - **And** shows error "Emergency Mode active - outbound calls disabled"
   - **And** running campaigns are paused automatically

## Tasks / Subtasks

- [x] **Task 1: Database Schema for Campaigns** (AC: 1, 3, 5)
  - [x] 1.1 Create migration: `campaigns` table
    - id (uuid), name (text), status (enum: draft/running/paused/completed)
    - custom_context (text), created_at, updated_at
  - [x] 1.2 Create migration: `campaign_calls` table
    - id (uuid), campaign_id (FK), customer_id (FK nullable), customer_phone, customer_name
    - call_status (enum: queued/ringing/completed/failed), booking_id (FK nullable)
    - vapi_call_id (text), call_direction ('outbound'), created_at
  - [x] 1.3 Add RLS policies for authenticated users

- [x] **Task 2: Campaign Server Actions** (AC: 1, 2, 3, 7)
  - [x] 2.1 Create `src/actions/campaigns.ts` with Zod schemas:
    - `createCampaign({ name, customContext, customerIds[], customerPhones[] })`
    - `startCampaign(campaignId)` - checks slots, emergency mode, concurrency
    - `pauseCampaign(campaignId)` / `resumeCampaign(campaignId)`
    - `getCampaigns()` / `getCampaignDetails(campaignId)`
  - [x] 2.2 Implement slot availability check using `check_slot_capacity` RPC
  - [x] 2.3 Check Emergency Mode before starting campaigns

- [x] **Task 3: Vapi Outbound Call Integration** (AC: 3, 6)
  - [x] 3.1 Create `src/lib/vapi.ts` helper:
    - `triggerOutboundCall({ phoneNumber, customContext })` 
    - Uses VAPI_API_KEY and VAPI_PHONE_ID env vars
  - [ ] 3.2 Create Edge Function `outbound-call-trigger/index.ts`:
    - Receives campaign_call_id, customer data, custom_context
    - Calls Vapi Create Call API with phoneNumberId
    - Updates campaign_call status to 'ringing', stores vapi_call_id
  - [ ] 3.3 Handle Vapi webhook responses for outbound calls:
    - Update call status on completion/failure
    - Link booking_id if booking was created during call
  - [ ] 3.4 **Modify `vapi-webhook-handler/index.ts`**:
    - Detect outbound calls via `call.direction` or `call.metadata`
    - Match `vapi_call_id` to `campaign_calls` table
    - Update campaign_call status when call ends

- [x] **Task 4: Campaign Queue Processor** (AC: 3, 4, 7)
  - [x] 4.1 Create campaign processing logic:
    - Use `OUTBOUND_CALL_DELAY_MS` constant (from `_shared/constants.ts`)
    - Check slot availability before EACH call
    - Check Emergency Mode before EACH call
    - Auto-pause campaign if slots=0 or emergency mode activates
  - [x] 4.2 Implement campaign resumption logic

- [x] **Task 5: Outbound Page UI** (AC: 1, 5, 6)
  - [x] 5.1 Replace placeholder `/outbound/page.tsx` with full implementation
  - [x] 5.2 Create `src/components/features/outbound/CampaignList.tsx`:
    - Campaign cards with StatusBadge
    - Summary stats (total/completed/booked/failed)
    - Skeleton loaders during initial load
  - [x] 5.3 Create `src/components/features/outbound/CreateCampaignDialog.tsx`:
    - Name input, custom context textarea
    - CSV upload component
    - Existing customer multiselect (from `customers` table)
    - E.164 phone validation
  - [x] 5.4 Create `src/components/features/outbound/CampaignDetailPanel.tsx`:
    - Real-time call progress list with WaveformIndicator for active calls
    - Pause/Resume buttons (keyboard: P/R)
    - Campaign stats
  - [x] 5.5 Add keyboard shortcuts: `N` new campaign, `P` pause, `R` resume

- [x] **Task 6: Real-Time Campaign Updates** (AC: 3, 4, 5)
  - [x] 6.1 Create `src/hooks/useCampaigns.ts`:
    - TanStack Query + Supabase Realtime subscription
  - [x] 6.2 Subscribe to `campaign_calls` table changes
  - [x] 6.3 Update campaign stats in real-time as calls complete
  - [x] 6.4 Use `useToast` for success/error feedback (consistent with bookings)

- [ ] **Task 7: Verification**
  - [ ] 7.1 Build passes: `npm run build`
  - [ ] 7.2 Create campaign with CSV upload AND existing customer selection
  - [ ] 7.3 Start campaign and verify Vapi calls trigger
  - [ ] 7.4 Verify auto-pause when slots = 0
  - [ ] 7.5 Verify auto-pause when Emergency Mode activates
  - [ ] 7.6 Verify real-time status updates with waveform indicators
  - [ ] 7.7 Verify keyboard shortcuts work

## Dev Notes

### Architecture Compliance

- **Server Actions** for dashboard mutations (create/pause/resume campaigns)
- **Edge Functions** for Vapi API calls (latency-critical outbound trigger)
- **TanStack Query + Supabase Realtime** for campaign status updates
- Follow patterns from `src/actions/bookings.ts` for Server Actions
- Follow patterns from `supabase/functions/vapi-webhook-handler` for Edge Functions
- Use `useToast` hook for async feedback (Toast pattern from UX spec)

### Environment Variables Required

```env
VAPI_API_KEY=your-vapi-api-key          # Required for API calls
VAPI_PHONE_ID=your-vapi-phone-number-id  # Required - purchase in Vapi dashboard
```

### Vapi Outbound Call API

```typescript
// POST https://api.vapi.ai/call
{
  "phoneNumberId": process.env.VAPI_PHONE_ID,  // REQUIRED
  "customer": {
    "number": "+919876543210"  // E.164 format
  },
  "assistant": {
    "model": {
      "provider": "openai",
      "model": "gpt-4o-mini"
    },
    "firstMessage": "Hi, this is AI Showroom calling...",
    "systemPrompt": "{{custom_context}}"
  },
  "metadata": {
    "campaign_call_id": "uuid",  // For tracking in webhook
    "direction": "outbound"
  }
}
```

### File Structure

```
src/
├── actions/campaigns.ts                    (NEW)
├── hooks/useCampaigns.ts                   (NEW)
├── lib/vapi.ts                             (NEW)
├── components/features/outbound/
│   ├── CampaignList.tsx                    (NEW)
│   ├── CreateCampaignDialog.tsx            (NEW)
│   └── CampaignDetailPanel.tsx             (NEW)
└── app/(dashboard)/outbound/page.tsx       (MODIFY)

supabase/
├── functions/
│   ├── outbound-call-trigger/index.ts      (NEW)
│   └── vapi-webhook-handler/index.ts       (MODIFY - outbound tracking)
└── migrations/202512XXXXXX_campaigns.sql   (NEW)
```

### Reusable Components

- `WaveformIndicator` from Story 3.4 - use for active outbound calls
- `StatusBadge` - reuse for campaign status display
- `Skeleton` - use for loading states in CampaignList

### UX Patterns (from UX Spec)

- **Keyboard shortcuts**: `N` create, `P` pause, `R` resume (Linear pattern)
- **Toast notifications**: All async actions use Toast feedback
- **Skeleton loaders**: For perceived performance on initial load
- **Waveform visualization**: Show for active outbound calls (trust indicator)

### Edge Cases

1. **Invalid phone numbers**: Validate E.164 format before queuing
2. **Vapi API failures**: Mark call as 'failed', continue campaign
3. **Campaign interruption**: State persists in DB if user refreshes
4. **Concurrent bookings**: Check slots before EACH call
5. **Duplicate numbers**: Prevent calling same number twice per campaign
6. **Emergency Mode activation mid-campaign**: Auto-pause immediately
7. **Missing VAPI_PHONE_ID**: Block campaign start with clear error

### Constants (add to `_shared/constants.ts`)

```typescript
export const OUTBOUND_CALL_DELAY_MS = 2500;  // 2.5s between calls
export const MAX_CONCURRENT_CALLS = 5;        // PRD NFR8
```

### Previous Story Learnings (3.4)

- ✅ WaveformIndicator works well for live call visualization
- ✅ StatusBadge patterns reusable for campaign statuses
- ✅ Supabase Realtime subscription pattern in `useLiveBookings`
- ✅ TanStack Query cache invalidation keeps UI in sync

### References

- [Source: docs/architecture.md#API & Communication Patterns]
- [Source: docs/prd.md#FR11, FR12, FR13, FR14]
- [Source: docs/ux-design-specification.md#UX Consistency Patterns]
- [Source: supabase/functions/vapi-webhook-handler/index.ts]

## Dev Agent Record

### Context Reference

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

- `supabase/migrations/202512XXXXXX_campaigns.sql` (NEW)
- `src/actions/campaigns.ts` (NEW)
- `src/lib/vapi.ts` (NEW)
- `src/hooks/useCampaigns.ts` (NEW)
- `src/components/features/outbound/CampaignList.tsx` (NEW)
- `src/components/features/outbound/CreateCampaignDialog.tsx` (NEW)
- `src/components/features/outbound/CampaignDetailPanel.tsx` (NEW)
- `src/app/(dashboard)/outbound/page.tsx` (MODIFIED)
- `supabase/functions/outbound-call-trigger/index.ts` (NEW)
- `supabase/functions/vapi-webhook-handler/index.ts` (MODIFIED)
- `supabase/functions/_shared/constants.ts` (MODIFIED)
