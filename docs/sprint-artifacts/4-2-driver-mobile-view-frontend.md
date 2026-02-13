# Story 4.2: Driver Mobile View (Frontend)

Status: done

## Story

As a Driver,
I want to see my current assigned task on my phone,
so that I know where to go next.

## Acceptance Criteria

1. **AC1: Current Job Card Display**
   - **Given** I am logged in as a driver on a mobile browser
   - **When** I view the driver home page (`/driver`)
   - **Then** I see a large card with "Current Job" details:
     - Customer Name (from `customers.name`)
     - Pickup Address (from `customers.address` or fallback to vehicle_details)
     - Scheduled Time (from `service_slots.slot_time`)
     - "Open in Maps" button (Google Maps link)
   - **And** the card has large touch targets (48px+ buttons)

2. **AC2: No Active Jobs State**
   - **Given** I have no bookings assigned to me (or all are completed)
   - **When** I view the driver home page
   - **Then** I see a friendly "No active jobs" message with icon
   - **And** a subtle "Pull to refresh" hint
   - **And** the page auto-refreshes via Realtime subscription

3. **AC3: Driver Authentication**
   - **Given** a driver record with `user_id` linked to `auth.users`
   - **When** the driver logs in with their credentials
   - **Then** they are redirected to `/driver` (not `/bookings`)
   - **And** the route is protected (unauthenticated users redirected to `/login`)
   - **Prerequisite:** Task 0 creates driver-auth linkage

4. **AC4: Real-Time Updates**
   - **Given** I am viewing the driver page
   - **When** a new booking is assigned to me (via auto-assignment or manual)
   - **Then** the job card appears instantly without page refresh
   - **And** I see a toast notification "New job assigned!"

5. **AC5: Mobile-First Responsive Design**
   - **Given** the driver view
   - **When** viewed on mobile (< 768px)
   - **Then** the layout is full-width with no sidebar
   - **And** typography is large and readable
   - **And** all touch targets meet 48px minimum

## Tasks / Subtasks

- [x] **Task 0: Database Prerequisites** (AC: 3) ⚠️ CRITICAL
  - [x] 0.1 Add `user_id UUID REFERENCES auth.users(id)` column to `drivers` table
  - [x] 0.2 Create RLS policy for drivers to only see their own bookings:
    ```sql
    CREATE POLICY "Drivers can view own assigned bookings"
      ON bookings FOR SELECT TO authenticated
      USING (assigned_driver_id = (
        SELECT id FROM drivers WHERE user_id = auth.uid()
      ));
    ```
  - [x] 0.3 Add `address TEXT` column to `customers` table (or use existing field)
  - [x] 0.4 Apply migrations: `supabase db push`

- [x] **Task 1: Create Driver Route & Layout** (AC: 3, 5)
  - [x] 1.1 Create `src/app/(driver)/layout.tsx` - minimal shell without dashboard sidebar
  - [x] 1.2 Create `src/app/(driver)/driver/page.tsx` - driver home page
  - [x] 1.3 Add auth protection in layout (redirect to /login if unauthenticated)
  - [x] 1.4 Update root `page.tsx` to detect driver role via `getDriverForCurrentUser()` and redirect

- [x] **Task 2: Create Driver Server Actions** (AC: 1, 3)
  - [x] 2.1 Add to `src/actions/drivers.ts`:
    ```typescript
    export async function getDriverForCurrentUser() {
      const supabase = await createSupabaseServerClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { error: 'Not authenticated' };
      
      const { data, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (error) return { error: 'Not a driver' };
      return { data };
    }
    ```

- [x] **Task 3: Create Driver Hook** (AC: 1, 2, 4)
  - [x] 3.1 Create `src/hooks/useDriverBookings.ts` following `useLiveBookings` pattern:
    - Query bookings where `assigned_driver_id = driverId` AND `status IN ('confirmed', 'in_progress')`
    - Order by `service_slots.slot_time ASC` (earliest first)
    - Return current active job (first booking in list)
    - Include Realtime subscription for instant updates
  - [x] 3.2 Add toast callback on new assignment detection

- [x] **Task 4: Create Job Card Component** (AC: 1, 5)
  - [x] 4.1 Create `src/components/features/driver/CurrentJobCard.tsx`:
    - Large card with customer name, time, address
    - "Open in Maps" button: `https://www.google.com/maps/search/?api=1&query={address}`
    - Reuse `StatusBadge` from `@/components/shared/StatusBadge`
    - Minimum 48px button height per UX spec
  - [x] 4.2 Create `src/components/features/driver/NoJobsCard.tsx`:
    - Use Lucide `CheckCircle2` icon
    - "You're all caught up!" messaging

- [x] **Task 5: Integrate & Wire Up** (AC: 1, 2, 4)
  - [x] 5.1 Wire `useDriverBookings` hook in driver page
  - [x] 5.2 Add toast notification on new assignment (via Realtime callback)
  - [x] 5.3 Use `shadcn/ui` Skeleton component for loading state

- [x] **Task 6: Verification**
  - [x] 6.1 Test: Login as driver → redirected to /driver
  - [x] 6.2 Test: Assigned booking → job card displays with correct data
  - [x] 6.3 Test: No assigned bookings → "No active jobs" message
  - [x] 6.4 Test: Manager assigns booking → driver view updates instantly
  - [x] 6.5 Test: Mobile responsiveness at 375px width
  - [x] 6.6 Build passes: `npm run build`

## Dev Notes

### Architecture Compliance

- **Separate Route Group:** Use `(driver)` route group to avoid inheriting dashboard layout
- **TanStack Query + Realtime:** Follow `useLiveBookings` pattern exactly (see below)
- **Server Components:** Page as RSC, job card as Client Component for realtime
- **RLS Required:** Driver can ONLY see bookings assigned to them (Task 0.2)

### Driver Authentication - Required Approach

**⚠️ CRITICAL:** Drivers MUST have `user_id` column linking to `auth.users`:

```sql
-- Migration: Add user_id to drivers
ALTER TABLE drivers ADD COLUMN user_id UUID REFERENCES auth.users(id) UNIQUE;
CREATE INDEX idx_drivers_user_id ON drivers(user_id);
```

Role detection in root `page.tsx`:
```typescript
const { data: driver } = await getDriverForCurrentUser();
if (driver) redirect('/driver');
else redirect('/bookings'); // Manager view
```

### Reuse Patterns

**Follow `useLiveBookings` structure exactly:**
```typescript
// src/hooks/useDriverBookings.ts
"use client"
import { useEffect, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

export function useDriverBookings(driverId: string) {
  const supabase = createSupabaseBrowserClient()
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<'connecting' | 'connected' | 'error'>('connecting')

  const { data, isLoading, error } = useQuery({
    queryKey: ["driver-bookings", driverId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select(`*, customers:customer_id(*), service_slots:service_slot_id(*)`)
        .eq("assigned_driver_id", driverId)
        .in("status", ["confirmed", "in_progress"])
        .order("service_slots(slot_time)", { ascending: true })
      if (error) throw error
      return data
    },
    enabled: !!driverId,
  })

  useEffect(() => {
    const channel = supabase
      .channel(`driver-${driverId}-bookings`)
      .on("postgres_changes", {
        event: "*", schema: "public", table: "bookings",
        filter: `assigned_driver_id=eq.${driverId}`
      }, () => queryClient.invalidateQueries({ queryKey: ["driver-bookings", driverId] }))
      .subscribe((s) => setStatus(s === 'SUBSCRIBED' ? 'connected' : 'error'))
    return () => supabase.removeChannel(channel)
  }, [supabase, queryClient, driverId])

  return { currentJob: data?.[0], isLoading, error, status }
}
```

### Multiple Job Prioritization

If driver has multiple assigned bookings, show the **earliest by slot_time**. The query orders by `slot_time ASC`, so `data[0]` is always the most urgent job.

### Google Maps Link

```typescript
const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
```

### Project Structure

```
src/app/(driver)/
├── layout.tsx          # Minimal auth-protected shell
└── driver/
    └── page.tsx        # Driver home page

src/components/features/driver/
├── CurrentJobCard.tsx  # Main job display (48px buttons)
└── NoJobsCard.tsx      # Empty state with CheckCircle2 icon

src/hooks/
└── useDriverBookings.ts  # Query + Realtime (follows useLiveBookings pattern)
```

### References

- [Source: src/hooks/useLiveBookings.ts] - Exact pattern to follow for realtime hook
- [Source: src/hooks/useDrivers.ts] - Existing hook structure reference
- [Source: src/actions/drivers.ts] - Add getDriverForCurrentUser() here
- [Source: docs/ux-design-specification.md#Responsive Design] - 48px touch targets
- [Source: docs/epics.md#Story 4.2] - Original requirements

## Dev Agent Record

### Context Reference
- `docs/project_context.md`
- `src/hooks/useLiveBookings.ts` (pattern reference)
- `docs/ux-design-specification.md` (48px touch targets)

### Agent Model Used
claude-sonnet-4-20250514 (Antigravity)

### Debug Log References
N/A - Build passed after ESLint fix

### Completion Notes List
- Created migration `20251214000003_driver_mobile_view_prerequisites.sql` with user_id, RLS policy, address column
- Created separate `(driver)` route group with minimal layout (no dashboard sidebar)
- Added `getDriverForCurrentUser()` server action for role detection
- Created `useDriverBookings` hook with TanStack Query + Realtime subscription + toast notifications
- Created `CurrentJobCard`, `NoJobsCard`, `DriverDashboard` components
- Updated root `page.tsx` for driver role-based redirect
- Build passes: `npm run build` ✅ (5.26 kB for /driver route)

### File List
- `supabase/migrations/20251214000003_driver_mobile_view_prerequisites.sql` [NEW]
- `src/app/(driver)/layout.tsx` [NEW]
- `src/app/(driver)/driver/page.tsx` [NEW]
- `src/hooks/useDriverBookings.ts` [NEW]
- `src/components/features/driver/CurrentJobCard.tsx` [NEW]
- `src/components/features/driver/NoJobsCard.tsx` [NEW]
- `src/components/features/driver/DriverDashboard.tsx` [NEW]
- `src/actions/drivers.ts` [MODIFIED]
- `src/app/page.tsx` [MODIFIED]

## Change Log
- 2025-12-14: Story drafted via create-story workflow (YOLO mode)
- 2025-12-14: Validation applied - added Task 0 (DB prerequisites), driver RLS policy, getDriverForCurrentUser() action, refined hook pattern, added address source clarification
- 2025-12-14: Implementation complete - all tasks done, build passes ✅
