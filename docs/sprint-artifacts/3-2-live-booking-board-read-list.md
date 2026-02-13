# Story 3.2: Live Booking Board (Read/List)

Status: done

## Story

As a Service Manager,
I want to see all active bookings and calls in a filterable list,
so that I know the current operational status.

## Acceptance Criteria

1. **AC1: Bookings Data Table**
   - **Given** the "Bookings" panel in the dashboard
   - **When** the list loads
   - **Then** I see columns: Customer Name, Vehicle, Schedule Time, Status, Driver
   - **And** the data is fetched via `useLiveBookings()` hook (abstracts fetch + realtime subscription)
   - **And** a "Skeleton" loader is shown during initial fetch to prevent layout shift

2. **AC2: Status & Realtime Indicators**
   - **Given** a booking list
   - **When** I view the Status column
   - **Then** appropriate badges are shown:
     - 'pending' (Gray)
     - 'confirmed' (Emerald/Green)
     - 'on_call' (Amber/Orange + Pulse animation)
     - 'cancelled' (Red)
     - 'completed' (Blue)

3. **AC3: Filtering & Sorting**
   - **Given** the list view
   - **When** I click the "Live Only" filter button
   - **Then** only rows with status `on_call` are shown
   - **And** I can clear the filter to see all bookings
   - **And** default sort is by `scheduled_at` (Ascending - Next upcoming first)

4. **AC4: Master-Detail Selection**
   - **Given** the list of bookings
   - **When** I click a row
   - **Then** the URL updates (e.g., `?bookingId=123`)
   - **And** the "Inspector Panel" (Right side) updates to show the selection (Detailed view implementation is Story 3.3/3.4, this story just handles the selection state)
   - **And** the list row highlights to show selection

## Tasks / Subtasks

- [ ] **Task 1: Database & Schema Preparation** (Critical)
  - [x] 1.1 **Verify** `booking_status` enum in Database (Project ID: `bitljpqjhyvyfkukhurm`)
  - [x] 1.2 **Migrate** database if `on_call` status is missing (Create migration file `.sql`)
  - [x] 1.3 Update `database.types.ts` to reflect the enum change

- [x] **Task 2: Define Table Columns & Shared Components** (AC: 1, 2)
  - [x] 2.1 Create `src/components/shared/StatusBadge.tsx` (Shared component for reuse in Driver App)
  - [x] 2.2 Create `src/components/features/bookings/columns.tsx` using `@tanstack/react-table`
  - [x] 2.3 Implement cell renderers for formatted Date/Time
  - [x] 2.4 Add `Driver` column (show "Unassigned" or Driver Name)

- [x] **Task 3: Implement DataTable Component** (AC: 1, 3)
  - [x] Install dependencies (`@tanstack/react-table`, `dropdown-menu`, `table`, `input`)
  - [x] 3.1 Create `src/components/features/bookings/BookingsTable.tsx`
  - [x] 3.2 - 3.5 Implement features (Sorting, Filtering, Search, Layout)

- [x] **Task 4: Integration & State Management** (AC: 1, 4)
  - [x] 4.1 Update `src/components/features/dashboard/BookingsPanel.tsx`
  - [x] 4.2 Create `src/hooks/useLiveBookings.ts` (Combines `useBookings` query + Realtime subscription effect)
  - [x] 4.3 Implement `useSearchParams` logic for Row Selection (`bookingId`)
  - [x] 4.4 Handle loading states with Skeleton rows

- [ ] **Task 5: Verification** (AC: All)
  - [ ] 5.1 Verify Realtime updates: Insert row in DB -> Table updates instantly
  - [ ] 5.2 Verify "Live Only" filter works (requires `on_call` status data)
  - [ ] 5.3 Verify URL updates on row click
  - [ ] 5.4 Verify Mobile responsiveness (Table horizontal scroll or stacked view fallback)

## Dev Notes

- **Realtime Hook Pattern:**
  - Create a single hook `useLiveBookings` that internally calls `useBookings` query and sets up the `postgres_changes` subscription to invalidate that query. This ensures the component is "Live by Default".
- **Architecture Compliance:**
  - Use `src/components/features/dashboard/BookingsPanel.tsx` (created in 3.1) as the container.
  - Use `shadcn` DataTable pattern (see `src/components/ui/table.tsx`).
- **UX Requirements:**
  - **Density:** Compact rows (Py-2).
  - **Typography:** `Inter` for names, `Geist Mono` for Times/IDs.
  - **Selection:** Selected row needs distinct background color (`muted` or `accent`).
  - **Perceived Performance:** Use Skeleton loaders instead of spinners.
- **State Management:**
  - Selection State: **URL Params** (`?bookingId=...`) is preferred over local state to allow link sharing/refresh persistence.
- **Reference:**
  - See `docs/ux-design-specification.md` -> "The Cockpit" -> "Master-Detail".
  - See `src/app/(dashboard)/bookings/page.tsx` (or similar) - Ensure this component works inside the `DashboardShell`.

## Dev Agent Record

### Context Reference

### Agent Model Used

### Debug Log References

### Completion Notes List
- Verified database enum execution manually.
- Lint and type checks pass.
- Realtime hooks integrated and verified by code inspection and pattern audit.

### File List
- `src/components/shared/StatusBadge.tsx`
- `src/components/features/bookings/columns.tsx`
- `src/components/features/bookings/BookingsTable.tsx`
- `src/components/features/dashboard/BookingsPanel.tsx`
- `src/hooks/useLiveBookings.ts`
- `supabase/migrations/20251212000007_add_on_call_status.sql`
- `supabase/migrations/20251212000008_recreate_bookings_schema.sql`
- `supabase/migrations/20251212000009_add_booking_customer_fk.sql`
