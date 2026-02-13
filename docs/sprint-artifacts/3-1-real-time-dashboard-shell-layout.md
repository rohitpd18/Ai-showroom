# Story 3.1: Real-Time Dashboard Shell & Layout

Status: done

## Story

As a Service Manager,
I want a split-screen dashboard that updates in real-time,
so that I can monitor operations without hitting refresh.

## Acceptance Criteria

1. **AC1: Cockpit Layout Structure**
   - **Given** the dashboard page loads
   - **When** I view the application
   - **Then** I see a "Cockpit" layout: Sidebar | Main Panel | Inspector Panel
   - **And** the layout uses `ResizablePanel` for adjustable widths

2. **AC2: Supabase Realtime Connection**
   - **Given** the dashboard is loaded
   - **When** the component mounts
   - **Then** a WebSocket connection is established via Supabase Realtime
   - **And** the connection status is visible (optional indicator)

3. **AC3: Live Booking Updates**
   - **Given** a new booking is inserted in the database
   - **When** the Realtime event triggers
   - **Then** the bookings list updates instantly (<1s) via TanStack Query cache invalidation
   - **And** no manual refresh is required

4. **AC4: Responsive Layout**
   - **Given** different screen sizes
   - **When** I view the dashboard
   - **Then** the layout adapts per UX spec breakpoints (Desktop/Tablet/Mobile)

## Tasks / Subtasks

- [ ] **Task 1: Modify Existing Dashboard Layout** (AC: 1, 4)
  - [ ] 1.1 Install shadcn components: `npx shadcn@latest add resizable sheet`
  - [ ] 1.2 **MODIFY** `/app/(dashboard)/layout.tsx` - replace header with Sidebar component
  - [ ] 1.3 Create `src/components/features/dashboard/Sidebar.tsx` with navigation:
    - Bookings (default)
    - Drivers
    - Outbound Campaigns
    - Settings
  - [ ] 1.4 Create `src/components/features/dashboard/DashboardShell.tsx` with ResizablePanel layout
  - [ ] 1.5 Create `/app/(dashboard)/page.tsx` using DashboardShell (replaces existing)
  - [ ] 1.6 Implement responsive breakpoints using Tailwind `md:` and `lg:` prefixes

- [ ] **Task 2: Create Bookings Hook with Realtime** (AC: 2, 3)
  - [ ] 2.1 Create `src/hooks/useBookings.ts` following `useDrivers.ts` pattern:
    - `useBookings()` - query hook
    - `useCreateBooking()` - mutation hook
    - `useCancelBooking()` - mutation hook
  - [ ] 2.2 Create `src/hooks/useRealtimeBookings.ts` extending `useBookings`:
    - Subscribe to `bookings` table postgres_changes
    - Invalidate `['bookings']` query on insert/update/delete
    - Track connection status (connected/disconnected/error)
  - [ ] 2.3 Verify Realtime RLS policy allows SELECT on `bookings` table

- [ ] **Task 3: Create Panel Components** (AC: 1)
  - [ ] 3.1 Create `src/components/features/dashboard/BookingsPanel.tsx` (left panel)
    - Placeholder title: "Bookings"
    - Will be populated in Story 3.2
  - [ ] 3.2 Create `src/components/features/dashboard/InspectorPanel.tsx` (right panel)
    - Placeholder: "Select a booking to view details"
    - Will be interactive in Story 3.2

- [ ] **Task 4: Testing & Validation** (AC: 2, 3, 4)
  - [ ] 4.1 Verify Realtime subscription connects on mount (check console)
  - [ ] 4.2 Test live update: insert booking via Supabase Studio → verify UI updates
  - [ ] 4.3 Verify responsive layout at desktop (>1024px) and mobile (<768px)

## Dev Notes

### Critical: Existing Code Awareness

**Existing Files to MODIFY (not create from scratch):**
- `src/app/(dashboard)/layout.tsx` - Has auth check, GlobalBanner, logout button
- `src/app/(dashboard)/page.tsx` - Current dashboard landing page

**Existing Hook Pattern (follow this):**
```typescript
// src/hooks/useDrivers.ts - REFERENCE PATTERN
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getDrivers, createDriver } from '@/actions/drivers'

export function useDrivers() {
  return useQuery({
    queryKey: ['drivers'],
    queryFn: () => getDrivers(),
  })
}

export function useCreateDriver() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => createDriver(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['drivers'] }),
  })
}
```

### Realtime Hook Pattern

```typescript
// src/hooks/useRealtimeBookings.ts
import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'

export function useRealtimeBookings() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<'connecting' | 'connected' | 'error'>('connecting')
  
  useEffect(() => {
    const supabase = createSupabaseBrowserClient()
    const channel = supabase
      .channel('bookings-realtime')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'bookings' },
        () => queryClient.invalidateQueries({ queryKey: ['bookings'] })
      )
      .subscribe((status) => {
        setStatus(status === 'SUBSCRIBED' ? 'connected' : 'connecting')
      })
    
    return () => { supabase.removeChannel(channel) }
  }, [queryClient])
  
  return { status }
}
```

### Realtime RLS Requirement

Supabase Realtime requires RLS policies that allow SELECT. Verify this policy exists:
```sql
-- Check in Supabase Dashboard → Auth → Policies
-- bookings table should have: SELECT for authenticated users
```

### Sidebar Navigation Items

| Item | Route | Icon |
|------|-------|------|
| Bookings | `/` | `Calendar` |
| Drivers | `/drivers` | `Users` |
| Campaigns | `/outbound` | `Phone` |
| Settings | `/settings` | `Settings` |

### UX Compliance

Per UX spec "The Cockpit":
- **Speed > Beauty**: Keep layout lightweight
- **Context Preservation**: Sidebar + Main stay visible when Inspector opens
- **Master-Detail**: Left panel holds list, right shows details

## References

- [Existing Layout](file:///media/rohit/sda8/AI/AI Showroom/src/app/(dashboard)/layout.tsx): Auth check, GlobalBanner to preserve
- [Hook Pattern](file:///media/rohit/sda8/AI/AI Showroom/src/hooks/useDrivers.ts): TanStack Query pattern to follow
- [UX Spec](file:///media/rohit/sda8/AI/AI Showroom/docs/ux-design-specification.md): Cockpit layout, breakpoints, colors
- [Architecture](file:///media/rohit/sda8/AI/AI Showroom/docs/architecture.md): Realtime + TanStack Query strategy

## Dev Agent Record

### Agent Model Used

### Completion Notes List

### File List

## Change Log
- 2025-12-12: Story drafted via create-story workflow
- 2025-12-12: Quality validation applied (7 improvements)
