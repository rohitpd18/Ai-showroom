# Story 4.1: Auto-Assignment Logic (Backend)

Status: done

## Story

As a System,
I want to automatically assign a driver to a confirmed booking,
so that no human dispatch intervention is needed.

## Acceptance Criteria

1. **AC1: Automatic Driver Assignment on Confirmation**
   - **Given** a booking status changes to 'confirmed'
   - **When** the database trigger fires
   - **Then** a PG function finds the first 'available' driver (ordered by created_at)
   - **And** updates the booking's `assigned_driver_id`
   - **And** sets the driver's status to 'busy'

2. **AC2: No Available Drivers Handling**
   - **Given** no drivers have status = 'available'
   - **When** assignment runs
   - **Then** the booking remains with `assigned_driver_id = NULL`
   - **And** the dashboard shows "Unassigned" indicator (existing from Story 3.2)
   - **Note**: "Alert flag" deferred - existing UI already shows unassigned state

3. **AC3: Assignment on Manual Confirmation**
   - **Given** a Manager manually confirms a pending booking via Dashboard
   - **When** the booking status updates to 'confirmed'
   - **Then** the same trigger fires and assigns a driver automatically

4. **AC4: Assignment Rollback on Cancellation**
   - **Given** a booking with an assigned driver is cancelled
   - **When** the booking status changes to 'cancelled'
   - **Then** the driver's status returns to 'available'
   - **And** `assigned_driver_id` remains (for history) but driver becomes free

## Tasks / Subtasks

- [x] **Task 1: Database Function for Driver Assignment** (AC: 1, 2)
  - [x] 1.1 Create migration: `assign_driver_to_booking(booking_id UUID)` PG function
    - Query drivers with status = 'available'
    - Order by `created_at` (FIFO - first registered gets first job)
    - If found: UPDATE booking.assigned_driver_id, UPDATE driver.status = 'busy'
    - If not found: Return without error (booking stays unassigned)
  - [x] 1.2 Add SECURITY DEFINER for cross-table updates

- [x] **Task 2: Database Trigger on Booking Status Change** (AC: 1, 3)
  - [x] 2.1 Create migration: `on_booking_confirmed` trigger
    - AFTER UPDATE on `bookings`
    - Condition: NEW.status = 'confirmed' AND OLD.status != 'confirmed'
    - Action: CALL `assign_driver_to_booking(NEW.id)`
  - [x] 2.2 Also trigger on INSERT if status = 'confirmed' (for AI-created bookings)

- [x] **Task 3: Release Driver on Cancellation** (AC: 4)
  - [x] 3.1 Create migration: `release_driver_on_cancel` trigger
    - AFTER UPDATE on `bookings`
    - Condition: NEW.status = 'cancelled' AND OLD.assigned_driver_id IS NOT NULL
    - Action: UPDATE driver.status = 'available' WHERE id = OLD.assigned_driver_id
  - [x] 3.2 Test edge case: Driver already busy with another booking

- [x] **Task 4: Update Types & Verify RLS** (AC: All)
  - [x] 4.1 Regenerate `database.types.ts`: `npm run gen-types`
  - [x] 4.2 Verify RLS allows trigger to UPDATE drivers table (SECURITY DEFINER handles this)
  - [x] 4.3 Verify `driver_status` enum has 'available', 'busy', 'offline' values

- [x] **Task 5: Verification**
  - [x] 5.1 Test: Create booking via AI → driver auto-assigned
  - [x] 5.2 Test: Create pending booking, then confirm via Dashboard → driver auto-assigned
  - [x] 5.3 Test: No available drivers → booking unassigned (no error)
  - [x] 5.4 Test: Cancel booking → driver released back to 'available'
  - [x] 5.5 Build passes: `npm run build`

- [x] **Task 6: Code Review Fixes** (AI Review)
  - [x] 6.1 Create automated verification tests: `supabase/tests/4-1-auto-assignment-tests.sql`
  - [x] 6.2 Security: Revoke public RPC access to `assign_driver_to_booking`
  - [x] 6.3 Data integrity: Add `release_driver_on_delete` trigger for hard-deleted bookings

## Dev Notes

### Architecture Compliance

- **Database Triggers:** Consistent with Epic 2 pattern (Story 2.4). Use PG functions + triggers, NOT application-level logic.
- **No Edge Function Required:** PG functions are sufficient for synchronous assignment. Edge Functions add latency.
- **SECURITY DEFINER:** Required for trigger function to update both `bookings` and `drivers` tables.

### Assignment Algorithm

**Simple FIFO (First In, First Out):**
```sql
SELECT id FROM drivers
WHERE status = 'available'
ORDER BY created_at ASC
LIMIT 1
FOR UPDATE SKIP LOCKED; -- Prevent race conditions
```

**Rationale:** 
- Simple, predictable, fairness-based.
- `SKIP LOCKED` prevents two bookings from grabbing the same driver.
- Future enhancement: Add distance-based or skill-based assignment.

### Existing Schema

```sql
-- drivers table (from Story 1.4)
CREATE TABLE drivers (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  status driver_status NOT NULL DEFAULT 'offline', -- available, busy, offline
  current_location JSONB,
  created_at TIMESTAMPTZ
);

-- bookings table
CREATE TABLE bookings (
  ...
  assigned_driver_id UUID REFERENCES drivers(id),
  status booking_status NOT NULL, -- pending, confirmed, cancelled, completed, in_progress, on_call
  ...
);
```

### Edge Cases

1. **Concurrent Confirmations:** `FOR UPDATE SKIP LOCKED` ensures only one booking gets each driver.
2. **Driver Already Busy:** Only select drivers with status = 'available'.
3. **Booking Re-confirmed:** Trigger only fires when transitioning TO 'confirmed' (not already confirmed).
4. **Manual Override:** If Manager manually assigns driver (Story 4.3), driver status should also update to 'busy'.

### Previous Story Learnings (Epic 3)

- ✅ Database triggers are reliable for count management (Story 2.4)
- ✅ `SECURITY DEFINER` pattern works for cross-table operations
- ✅ Realtime subscriptions already pick up booking changes (no extra work needed)

### References

- [Source: docs/architecture.md#Data Architecture] - Database triggers pattern
- [Source: docs/epics.md#Story 4.1] - Original requirements
- [Source: supabase/migrations/20251212000003_booking_triggers.sql] - Existing trigger pattern
- [Source: docs/sprint-artifacts/2-4-booking-creation-modification.md] - Review of trigger approach

## Dev Agent Record

### Context Reference
- `docs/project_context.md`
- `supabase/migrations/20251212000003_booking_triggers.sql` (existing trigger pattern)

### Agent Model Used
claude-sonnet-4-20250514 (Antigravity)

### Debug Log References
N/A - Build passed first attempt

### Completion Notes List
- Created `assign_driver_to_booking(p_booking_id UUID)` PG function with SECURITY DEFINER
- Uses `FOR UPDATE SKIP LOCKED` to prevent race conditions
- Created `handle_booking_confirmation()` trigger function for INSERT/UPDATE to confirmed
- Created `handle_booking_cancellation()` trigger function with edge case handling for drivers with multiple bookings
- Regenerated TypeScript types via `npm run gen-types`
- Build passes: `npm run build` ✅

### File List
- `supabase/migrations/20251214000001_auto_assignment.sql` [NEW]
- `supabase/migrations/20251214000002_auto_assignment_security_fixes.sql` [NEW]
- `supabase/tests/4-1-auto-assignment-tests.sql` [NEW]
- `src/types/database.types.ts` [MODIFIED]

## Change Log
- 2025-12-14: Story drafted via create-story workflow (YOLO mode)
- 2025-12-14: Implementation complete - all tasks done, migration deployed, build passes
- 2025-12-14: Code review fixes applied - added tests, secured RPC, added DELETE handler

