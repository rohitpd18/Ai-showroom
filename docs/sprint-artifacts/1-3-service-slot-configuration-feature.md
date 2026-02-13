# Story 1.3: Service Slot Configuration Feature

Status: done

## Story

As a Service Manager,
I want to define the daily service slot capacity,
so that the AI knows exactly how many bookings it can sell for a given day.

## Acceptance Criteria

1. **Given** the Admin Dashboard "Settings" page
   **When** I select a date and enter a capacity (e.g., 20 slots)
   **Then** the system updates the `service_slots` table
   **And** the UI shows a success toast "Capacity Updated"

2. **Given** a live AI call
   **When** the AI queries for availability
   **Then** it respects the capacity set by this feature

## Developer Context

### 1. Technical Requirements

- **Framework**: Next.js 14.x (App Router)
- **State**: TanStack Query v5
- **UI**: shadcn/ui (`Calendar`, `Input`, `Button`, `Card`, `toast`)
- **Database**: `service_slots` table

### 2. Schema Fix (CRITICAL)

The `service_slots` table needs a UNIQUE constraint on `slot_time` for upsert to work.

Create migration `supabase/migrations/20251211000002_slot_unique.sql`:

```sql
-- Add unique constraint for upsert support
ALTER TABLE service_slots ADD CONSTRAINT service_slots_slot_time_key UNIQUE (slot_time);
```

### 3. Implementation Steps

#### 3.1 Route & Page
- **Route**: `src/app/(dashboard)/settings/slots/page.tsx`

#### 3.2 UI Components
Create `src/components/features/settings/SlotConfigForm.tsx`:
- Date picker / Date range picker
- Capacity input (number)
- Submit button
- Existing slots table with delete action

#### 3.3 Server Actions
Create `src/actions/slots.ts`:

```typescript
'use server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function upsertSlotCapacity(date: string, capacity: number) {
  const supabase = createSupabaseServerClient()
  const { error } = await supabase
    .from('service_slots')
    .upsert(
      { slot_time: date, capacity, booked_count: 0 },
      { onConflict: 'slot_time' }
    )
  if (error) return { error: error.message }
  revalidatePath('/settings/slots')
  return { success: true }
}

export async function upsertBulkSlots(startDate: string, endDate: string, capacity: number) {
  const supabase = createSupabaseServerClient()
  const dates: { slot_time: string; capacity: number; booked_count: number }[] = []
  
  let current = new Date(startDate)
  const end = new Date(endDate)
  while (current <= end) {
    dates.push({ slot_time: current.toISOString().split('T')[0], capacity, booked_count: 0 })
    current.setDate(current.getDate() + 1)
  }
  
  const { error } = await supabase.from('service_slots').upsert(dates, { onConflict: 'slot_time' })
  if (error) return { error: error.message }
  revalidatePath('/settings/slots')
  return { success: true, count: dates.length }
}

export async function deleteSlot(id: string) {
  const supabase = createSupabaseServerClient()
  const { error } = await supabase.from('service_slots').delete().eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/settings/slots')
  return { success: true }
}

export async function getSlots(startDate: string, endDate: string) {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('service_slots')
    .select('*')
    .gte('slot_time', startDate)
    .lte('slot_time', endDate)
    .order('slot_time')
  if (error) return { error: error.message }
  return { data }
}
```

#### 3.4 TanStack Query Hooks
Create `src/hooks/useSlots.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getSlots, upsertSlotCapacity, upsertBulkSlots, deleteSlot } from '@/actions/slots'

export function useSlots(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ['slots', startDate, endDate],
    queryFn: () => getSlots(startDate, endDate),
  })
}

export function useUpsertSlot() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ date, capacity }: { date: string; capacity: number }) =>
      upsertSlotCapacity(date, capacity),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['slots'] }),
  })
}

export function useBulkUpsertSlots() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ startDate, endDate, capacity }: { startDate: string; endDate: string; capacity: number }) =>
      upsertBulkSlots(startDate, endDate, capacity),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['slots'] }),
  })
}

export function useDeleteSlot() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteSlot(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['slots'] }),
  })
}
```

### 4. Testing Requirements

1. Apply the new migration (`supabase db reset`)
2. Navigate to `/settings/slots`
3. Set single date capacity -> Verify toast
4. Set date range capacity -> Verify multiple slots created
5. Delete a slot -> Verify removal

## Completion Status
- [x] Schema migration with unique constraint
- [x] Settings page created
- [x] Single & bulk slot actions implemented
- [x] Delete slot action implemented
- [x] Server-side validation added (code review fix)
- [x] Bulk date range UI implemented (code review fix)
- [x] Delete confirmation dialog added (code review fix)

---

## Dev Agent Record

### Change Log
| Date | Change | Author |
|------|--------|--------|
| 2025-12-11 | Initial implementation | Dev Agent |
| 2025-12-11 | Code review fixes: server validation, bulk UI, delete confirm | Dev Agent |

### File List
| File | Action | Description |
|------|--------|-------------|
| `supabase/migrations/20251211000002_slot_unique.sql` | NEW | Unique constraint on slot_time |
| `src/app/(dashboard)/settings/slots/page.tsx` | NEW | Settings page route |
| `src/actions/slots.ts` | NEW | Server actions with Zod validation |
| `src/hooks/useSlots.ts` | NEW | TanStack Query hooks |
| `src/components/features/settings/SlotConfigForm.tsx` | NEW | Form with single/bulk mode toggle, date range picker, delete confirm |
| `src/components/providers/QueryProvider.tsx` | NEW | TanStack Query provider |
| `src/components/ui/calendar.tsx` | NEW | shadcn calendar component |
| `src/components/ui/form.tsx` | NEW | shadcn form component |
| `src/components/ui/popover.tsx` | NEW | shadcn popover component |
| `src/components/ui/table.tsx` | NEW | shadcn table component |
| `src/components/ui/toast.tsx` | NEW | shadcn toast component |
| `src/components/ui/toaster.tsx` | NEW | shadcn toaster component |
| `src/components/ui/alert-dialog.tsx` | NEW | shadcn alert dialog for delete confirmation |
| `src/hooks/use-toast.ts` | NEW | Toast hook |
| `src/app/layout.tsx` | MODIFIED | Added QueryProvider, Toaster, updated metadata |
| `src/types/database.types.ts` | MODIFIED | Regenerated from Supabase schema |
| `package.json` | MODIFIED | Added TanStack Query, date-fns dependencies |
