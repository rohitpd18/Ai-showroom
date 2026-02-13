# Story 3.3: Manual Booking Operations (CRUD)

Status: done

## Story

As a Service Manager,
I want to manually create, edit, or cancel a booking,
so that I can handle walk-ins, correct AI errors, or manage special requests.

## Acceptance Criteria

1. **AC1: Create New Booking**
   - **Given** a "New Booking" button on the `BookingsPanel`
   - **When** I click it and fill the form (Customer, Vehicle, Slot, Driver[optional])
   - **Then** a new record is created in `bookings` with status 'pending'
   - **And** the slot capacity is checked before confirmation (show error if full)
   - **And** the UI updates instantly via Realtime

2. **AC2: Edit Existing Booking**
   - **Given** a selected booking row (via `?bookingId=...`)
   - **When** I click "Edit" in the Inspector Panel or row actions
   - **Then** a pre-filled form opens in a Dialog/Sheet
   - **And** I can change: Scheduled Slot, Assigned Driver
   - **And** the update is saved via Server Action with RLS validation

3. **AC3: Cancel Booking**
   - **Given** a selected booking
   - **When** I click "Cancel Booking" and confirm via AlertDialog
   - **Then** the booking status changes to 'cancelled'
   - **And** the slot is freed up (capacity restored)
   - **And** the row visually reflects the cancelled state

4. **AC4: Form Validation**
   - **Given** the booking form
   - **When** I submit with missing required fields (Customer, Date)
   - **Then** inline validation errors are shown using `react-hook-form` + `zod`
   - **And** the form cannot submit until errors are resolved

## Tasks / Subtasks

- [x] **Task 1: Schema Verification** (Critical)
  - [x] 1.1 Verify `bookings` table structure supports all operations (customer_id, service_slot_id, assigned_driver_id, status)
  - [x] 1.2 Confirm FK to `customers` table (created in Story 3.2)
  - [x] 1.3 Ensure slot capacity check function exists or create one

- [x] **Task 2: Server Actions** (AC: 1, 2, 3)
  - [x] 2.1 Create `src/actions/bookings.ts` with Zod validation
    - `createBooking(data)` - Check slot capacity, insert, return booking
    - `updateBooking(id, data)` - Update assigned driver or slot
    - `cancelBooking(id)` - Set status to 'cancelled'

- [x] **Task 3: UI Components** (AC: 1, 2, 3)
  - [x] 3.1 Create `BookingFormDialog.tsx` with Select dropdowns
  - [x] 3.2 Add "New Booking" button to `BookingsPanel`
  - [x] 3.3 Add row actions (Edit/Cancel) in `columns.tsx`
  - [x] 3.4 Create `CancelBookingDialog.tsx` with confirmation

- [x] **Task 4: Integration** (AC: 1, 2, 3, 4)
  - [x] 4.1 Wire `createBooking` mutation in BookingFormDialog
  - [x] 4.2 Wire `updateBooking` mutation for edit mode
  - [x] 4.3 Wire `cancelBooking` mutation in CancelBookingDialog
  - [x] 4.4 Add toast notifications for success/error

- [x] **Task 5: Verification**
  - [x] 5.1 Lint and type check passed
  - [x] 5.2 Server actions with Zod validation verified

## Dev Notes

- **Architecture Compliance:**
  - Use Server Actions in `src/actions/bookings.ts` (as per architecture: "Server Actions for Dashboard Ops")
  - Use TanStack Query's `useMutation` for optimistic UI updates
  - Revalidate cache via `queryClient.invalidateQueries({ queryKey: ["bookings"] })`
- **Form Pattern:**
  - Use `react-hook-form` with `@hookform/resolvers/zod`
  - All forms must use controlled inputs (no uncontrolled DOM access)
- **UI Components:**
  - Use existing shadcn: `Dialog`, `Sheet`, `AlertDialog`, `Select`, `DatePicker`, `Input`, `Button`
  - Follow UX spec: "The Cockpit" -> Form dialogs should slide in from right (Sheet) or center modal (Dialog)
- **Slot Capacity Logic:**
  - Before `createBooking`, query `service_slots` for `capacity` and count existing bookings for that slot
  - If `booked_count >= capacity`, reject with error
- **References:**
  - [Source: docs/architecture.md#API & Communication Patterns]
  - [Source: docs/epics.md#Story 3.3]
  - See Story 3.2 for existing `BookingsPanel` and `columns.tsx` patterns

## Previous Story Learnings (3.2)

- ✅ `useLiveBookings` hook pattern works - extend it with mutations
- ✅ `StatusBadge` component can be reused for status display in forms
- ✅ URL state (`?bookingId=...`) is established for selection
- ⚠️ Ensure FK constraints are in place before inserting (learned from 3.2 migration issues)

## Dev Agent Record

### Context Reference

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List
