# Story 3.4: Live Call Visualizer Component

Status: done

## Story

As a Service Manager,
I want to see a visual indicator when the AI is talking to a customer,
so that I can trust the system is working and identify live calls at a glance.

## Acceptance Criteria

1. **AC1: Waveform Visual Indicator**
   - **Given** a booking row with `status = 'on_call'`
   - **When** I view the dashboard
   - **Then** I see an animated waveform/audio-wave icon next to the status badge
   - **And** the icon animates continuously to simulate "live" audio activity

2. **AC2: Row Highlighting for Live Calls**
   - **Given** any booking transitions to `status = 'on_call'`
   - **When** the row renders in the BookingsTable
   - **Then** the row has a distinct background color (amber/yellow gradient)
   - **And** the row is visually differentiated from other statuses

3. **AC3: Real-Time Status Updates**
   - **Given** a booking status changes in the database
   - **When** the change fires via Supabase Realtime
   - **Then** the row indicator updates instantly without page refresh
   - **And** the waveform animation starts/stops based on new status

## Tasks / Subtasks

- [x] **Task 1: Waveform Component** (AC: 1)
  - [x] 1.1 Create `src/components/shared/WaveformIndicator.tsx`
    - CSS keyframe animation for audio wave bars
    - Accepts `isActive` prop to start/stop animation
  - [x] 1.2 Integrate WaveformIndicator into `StatusBadge.tsx` for `on_call` status

- [x] **Task 2: Row Highlighting** (AC: 2)
  - [x] 2.1 Update `BookingsTable.tsx` to apply conditional row styles for `on_call` status
  - [x] 2.2 Use Tailwind `bg-gradient-to-r from-amber-50 to-orange-50` for visual distinction
  - [x] 2.3 Ensure row highlight animates on status change (subtle pulse)

- [x] **Task 3: Realtime Integration** (AC: 3)
  - [x] 3.1 Verify `useLiveBookings` hook correctly updates for status changes
  - [x] 3.2 Test: Change booking status to `on_call` in DB → UI updates instantly

- [x] **Task 4: Verification**
  - [x] 4.1 Lint and type check pass
  - [x] 4.2 Visual verification of waveform animation
  - [x] 4.3 Realtime status transition test

## Dev Notes

- **Existing Implementation:**
  - `StatusBadge.tsx` already has `animate-pulse` and a pinging dot for `on_call` status
  - Story 3.4 extends this with a full waveform animation component
- **Architecture Compliance:**
  - Use client components for animations (Server Components can't animate)
  - Leverage existing Supabase Realtime subscription from `useLiveBookings` hook
- **UI Components:**
  - Create `WaveformIndicator` as a pure presentational component
  - Use Tailwind keyframes for smooth CSS animations
- **Performance:**
  - CSS animations are GPU-accelerated; avoid JS-based animation loops
  - Keep animation simple (3-4 bars) to reduce DOM nodes

### References

- [Source: docs/architecture.md#Core Architectural Decisions - Realtime Strategy]
- [Source: docs/epics.md#Story 3.4]
- See Story 3.2 for `BookingsTable` and `useLiveBookings` patterns

## Previous Story Learnings (3.3)

- ✅ `StatusBadge` is reusable and already styled for `on_call`
- ✅ Server Actions with Zod work well for mutations
- ✅ TanStack Query cache invalidation keeps UI in sync
- ⚠️ Driver filter was using wrong enum value - verify any status comparisons

## Dev Agent Record

### Context Reference

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

- `src/components/shared/WaveformIndicator.tsx` (NEW)
- `src/components/shared/StatusBadge.tsx` (MODIFIED)
- `src/components/features/bookings/BookingsTable.tsx` (MODIFIED)
- `tailwind.config.ts` (MODIFIED)
