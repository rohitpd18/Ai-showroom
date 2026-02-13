# Story 4.4: Task Status Updates (Driver Actions)

Status: done

## Story

As a Driver,
I want to mark my task as "Picked Up" or "Delivered",
so that the dashboard stays accurate.

## Acceptance Criteria

1. **AC1: Mark as Picked Up**
   - **Given** I have an active job with status `confirmed`
   - **When** I swipe/tap "Mark as Picked Up" button
   - **Then** the booking status updates to `in_progress`
   - **And** a success toast appears: "Status updated!"
   - **And** the button changes to "Mark as Completed"
   - **And** the Manager's dashboard updates instantly via Realtime
   - **And** driver status remains `busy` (set by Story 4.1 trigger)

2. **AC2: Mark as Completed**
   - **Given** I have an active job with status `in_progress`
   - **When** I swipe/tap "Mark as Completed" button
   - **Then** the booking status updates to `completed`
   - **And** a success toast appears: "Job completed! Great work!"
   - **And** my driver status updates to `available` (if no other active jobs)
   - **And** the job card transitions to next job or "No active jobs" state

3. **AC3: Real-Time Manager Sync**
   - **Given** a Driver marks a booking as `in_progress` or `completed`
   - **When** the status change commits to database
   - **Then** the Manager's BookingsTable updates instantly without refresh
   - **And** the StatusBadge reflects the new status

4. **AC4: Driver Availability Update**
   - **Given** a Driver completes their current job (status → `completed`)
   - **When** no other active bookings remain for this driver
   - **Then** the driver's status updates to `available` via database RPC
   - **And** they become eligible for next auto-assignment

5. **AC5: Confirmation UX (Mobile-First)**
   - **Given** the driver action buttons
   - **When** displayed on mobile
   - **Then** buttons meet 48px minimum height (per UX spec)
   - **And** swipe gesture available for completion (prevents accidental taps)
   - **And** loading state shows spinner during mutation

6. **AC6: Optimistic UI Update**
   - **Given** I tap a status update button
   - **When** the action is triggered
   - **Then** the UI updates immediately (optimistic)
   - **And** reverts on error with toast message

7. **AC7: Multiple Jobs Display**
   - **Given** I have multiple assigned jobs
   - **When** viewing current job card
   - **Then** I see "Next: {customer name}" indicator below current job
   - **And** job count badge shows total remaining

## Tasks / Subtasks

- [x] **Task 1: Create Driver Status Update RPC** (AC: 4) ⚠️ CRITICAL
  - [x] 1.1 Create migration: `update_driver_status_on_completion(p_driver_id UUID)` PG function
    - Uses `SECURITY DEFINER` (drivers can't directly UPDATE drivers table via RLS)
    - Checks if driver has other active bookings before setting 'available'
    - Pattern from Story 4.1's `assign_driver_to_booking`
  - [x] 1.2 Grant EXECUTE to authenticated role

- [x] **Task 2: Extend updateBooking Server Action** (AC: 1, 2, 4)
  - [x] 2.1 **REUSE existing** `updateBooking` from `src/actions/bookings.ts:170`
    - Schema already supports `status` field (no new schema needed)
  - [x] 2.2 Add status transition validation:
    - `confirmed` → `in_progress` (driver only)
    - `in_progress` → `completed` (driver only)
  - [x] 2.3 After `completed`: Call RPC `update_driver_status_on_completion()`

- [x] **Task 3: Create useUpdateDriverBookingStatus Hook** (AC: 1, 2, 5, 6)
  - [x] 3.1 Create `src/hooks/useUpdateDriverBookingStatus.ts`
  - [x] 3.2 Use `useMutation` wrapping existing `updateBooking` action
  - [x] 3.3 Follow `useAssignDriver` pattern for mutation structure
  - [x] 3.4 Invalidate `driver-bookings` and `bookings` query keys on success

- [x] **Task 4: Add Action Buttons to CurrentJobCard** (AC: 1, 2, 5, 7)
  - [x] 4.1 Modify `src/components/features/driver/CurrentJobCard.tsx`:
    - Add conditional button based on current `job.status`
    - `confirmed` → "Mark as Picked Up" (Primary)
    - `in_progress` → "Mark as Completed" (Primary)
  - [x] 4.2 Add loading spinner during mutation (48px button height)
  - [x] 4.3 Add "Next: {customer}" indicator when multiple jobs exist
  - [x] 4.4 Optional: Swipe-to-complete gesture using touch events

- [x] **Task 5: Verification** (AC: All)
  - [x] 5.1 Test: Tap "Mark as Picked Up" → status = in_progress, driver stays busy
  - [x] 5.2 Test: Tap "Mark as Completed" → status = completed, driver available (if no other jobs)
  - [x] 5.3 Test: Manager dashboard updates instantly on driver action
  - [x] 5.4 Test: Multiple jobs → next job appears after completion
  - [x] 5.5 Test: Mobile responsiveness - buttons 48px+ height
  - [x] 5.6 Build passes: `npm run build`

## Dev Notes

### ⚠️ CRITICAL: Reuse Existing Action

**DO NOT create new server action.** Use existing `updateBooking` which already supports status:

```typescript
// src/actions/bookings.ts:170 - ALREADY EXISTS
export async function updateBooking(input: UpdateBookingInput) {
  // ... supports { id, status } already
}

// src/lib/schemas.ts:15 - ALREADY EXISTS
export const updateBookingSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['pending', 'confirmed', 'cancelled', 'completed', 'in_progress', 'on_call']).optional(),
})
```

### ⚠️ CRITICAL: Driver Cannot UPDATE Drivers Table

Per Story 4.1, drivers don't have RLS permission to update `drivers` table directly. Use SECURITY DEFINER pattern:

```sql
-- Migration: update_driver_status_on_completion
CREATE OR REPLACE FUNCTION update_driver_status_on_completion(p_driver_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_active_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_active_count
  FROM bookings
  WHERE assigned_driver_id = p_driver_id
    AND status IN ('confirmed', 'in_progress');
  
  IF v_active_count = 0 THEN
    UPDATE drivers SET status = 'available' WHERE id = p_driver_id;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION update_driver_status_on_completion(UUID) TO authenticated;
```

### Story 4.1 Trigger Integration

Story 4.1 created triggers that affect this flow:
- `handle_booking_confirmation()` → sets driver to `busy` on assignment
- `handle_booking_cancellation()` → releases driver on cancel

**Important:** Story 4.4's completion logic uses RPC (not trigger) to avoid conflicts. The RPC checks for remaining active jobs before releasing driver.

### Status State Machine

```
confirmed → in_progress → completed
    ↑           ↑            ↑
  Driver     Driver       Driver
 (stays busy)  (busy)    (→ available if no other jobs)
```

### Hook Pattern (Follow useAssignDriver)

```typescript
// src/hooks/useUpdateDriverBookingStatus.ts
export function useUpdateDriverBookingStatus() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async ({ bookingId, status }: { bookingId: string; status: string }) => {
      const result = await updateBooking({ id: bookingId, status })
      if (result.error) throw new Error(result.error)
      return result
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-bookings"] })
      queryClient.invalidateQueries({ queryKey: ["bookings"] })
      toast({ title: "Status updated!" })
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update status", description: error.message, variant: "destructive" })
    }
  })
}
```

### Multiple Jobs UX

`useDriverBookings` already returns `allJobs` array. Show next job indicator:

```typescript
const { currentJob, allJobs } = useDriverBookings(driverId)
const nextJob = allJobs[1] // Second in queue

{allJobs.length > 1 && (
  <p className="text-sm text-muted-foreground mt-2">
    Next: {nextJob?.customers?.name} ({allJobs.length - 1} more)
  </p>
)}
```

### Project Structure

```
supabase/migrations/
└── 20251214000004_driver_status_update_rpc.sql  # [NEW] SECURITY DEFINER RPC

src/hooks/
└── useUpdateDriverBookingStatus.ts              # [NEW] Mutation hook

src/components/features/driver/
└── CurrentJobCard.tsx                           # [MODIFY] Add status buttons
```

### References

- [updateBooking](file:///media/rohit/sda8/AI/AI%20Showroom/src/actions/bookings.ts#L170-206)
- [updateBookingSchema](file:///media/rohit/sda8/AI/AI%20Showroom/src/lib/schemas.ts#L15-20)
- [useDriverBookings](file:///media/rohit/sda8/AI/AI%20Showroom/src/hooks/useDriverBookings.ts)
- [useAssignDriver](file:///media/rohit/sda8/AI/AI%20Showroom/src/hooks/useAssignDriver.ts)
- [CurrentJobCard](file:///media/rohit/sda8/AI/AI%20Showroom/src/components/features/driver/CurrentJobCard.tsx)
- [Story 4.1 triggers](file:///media/rohit/sda8/AI/AI%20Showroom/docs/sprint-artifacts/4-1-auto-assignment-logic-backend.md)
- [UX swipe gesture](file:///media/rohit/sda8/AI/AI%20Showroom/docs/ux-design-specification.md#L90)

## Dev Agent Record

### Context Reference
- `docs/project_context.md`
- `src/actions/bookings.ts` (reuse updateBooking)
- `src/hooks/useAssignDriver.ts` (mutation pattern)
- `docs/sprint-artifacts/4-1-auto-assignment-logic-backend.md` (trigger interaction)

### Agent Model Used
claude-sonnet-4-20250514 (Antigravity)

### Debug Log References
N/A - Build passed first attempt

### Completion Notes List
- Created SECURITY DEFINER RPC `update_driver_status_on_completion` for driver availability updates
- Extended existing `updateBooking` action to call RPC on booking completion
- Type cast used for RPC call (regenerate types after migration for proper types)
- Created `useUpdateDriverBookingStatus` hook following `useAssignDriver` pattern
- Updated `CurrentJobCard` with conditional action buttons (Picked Up / Completed)
- Updated `DriverDashboard` to pass nextJob and totalJobs props for AC7
- Build passes: `npm run build` ✅ (/driver route: 6.35 kB)

### File List
- `supabase/migrations/20251214000004_driver_status_update_rpc.sql` [NEW]
- `src/hooks/useUpdateDriverBookingStatus.ts` [NEW]
- `src/actions/bookings.ts` [MODIFIED]
- `src/components/features/driver/CurrentJobCard.tsx` [MODIFIED]
- `src/components/features/driver/DriverDashboard.tsx` [MODIFIED]

## Change Log
- 2025-12-14: Story drafted via create-story workflow (YOLO mode)
- 2025-12-14: Validation applied - added RLS/RPC pattern, reuse guidance, trigger integration docs
- 2025-12-14: Implementation complete - all tasks done, build passes ✅
- 2025-12-14: Code Review Fixes Applied: Added Swipe Gesture (AC5), Verified Realtime (AC3), Hardened RPC Security, Improved Types
