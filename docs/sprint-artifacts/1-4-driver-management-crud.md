# Story 1.4: Driver Management CRUD

Status: done

## Story

As a Service Manager,
I want to manage the driver workforce list,
so that the system knows who is available to take jobs.

## Acceptance Criteria

1. **Given** the "Drivers" database view
   **When** I click "Add Driver" and enter details (Name, Phone)
   **Then** a new record is created in `drivers` table with status 'offline'
   **And** the UI updates to show the new driver

2. **Given** an existing driver
   **When** I toggle their status to 'available'
   **Then** they become eligible for auto-assignment

3. **Given** a driver record
   **When** I edit their phone number
   **Then** the change is saved to the database

4. **Given** a driver record
   **When** I click "Delete"
   **Then** the record is removed (or marked deleted if soft-delete preferred)

## Developer Context

### 1. Technical Requirements

- **Framework**: Next.js 14.x
- **State**: TanStack Query v5
- **UI**: shadcn/ui (`Table`, `Dialog`, `Form`, `Switch`, `Badge`, `AlertDialog`)
- **Database**: `drivers` table (already created in 1.1)
- **Validation**: Zod (E.164 Phone format required)

### 2. Implementation Steps

#### 2.1 Route & Page
- **Route**: `src/app/(dashboard)/drivers/page.tsx`
- **Component**: `DriverList` (Client Component)

#### 2.2 Server Actions
Create `src/actions/drivers.ts`:

```typescript
'use server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const DriverSchema = z.object({
  name: z.string().min(2),
  // E.164 Validation: + followed by 10-15 digits
  phone: z.string().regex(/^\+[1-9]\d{1,14}$/, "Must be E.164 format (e.g. +1234567890)")
})

export async function getDrivers() {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase.from('drivers').select('*').order('name')
  if (error) return { error: error.message }
  return { data }
}

export async function createDriver(data: { name: string; phone: string }) {
  const validation = DriverSchema.safeParse(data)
  if (!validation.success) return { error: validation.error.message }

  const supabase = createSupabaseServerClient()
  const { error } = await supabase.from('drivers').insert({ ...data, status: 'offline' })
  if (error) return { error: error.message }
  
  revalidatePath('/drivers')
  return { success: true }
}

export async function updateDriverStatus(id: string, status: 'available' | 'busy' | 'offline') {
  const supabase = createSupabaseServerClient()
  const { error } = await supabase.from('drivers').update({ status }).eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/drivers')
  return { success: true }
}

export async function deleteDriver(id: string) {
  const supabase = createSupabaseServerClient()
  const { error } = await supabase.from('drivers').delete().eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/drivers')
  return { success: true }
}
```

#### 2.3 UI Components
- **DriverTable**: Display name, phone, status badge, toggle, delete button.
- **AddDriverDialog**: Form with Zod validation (Name, Phone).
- **StatusToggle**: Switch component that calls `updateDriverStatus`.
- **DeleteConfirm**: AlertDialog for deletion.

### 3. Testing Requirements
1. Add a driver with invalid phone (e.g. "555-0100") -> Verify error.
2. Add a driver with E.164 phone (e.g. "+15550100") -> Verify success.
3. Toggle status -> Verify persistence.
4. Delete driver -> Verify removal from list.

## Completion Status
- [x] Driver List Page created
- [x] Server Actions implemented (with Zod validation)
- [x] Add Driver Dialog working
- [x] Status toggle functional
- [x] Delete functional

---

## Dev Agent Record

### Change Log
| Date | Change | Author |
|------|--------|--------|
| 2025-12-11 | Initial implementation | Dev Agent |

### File List
| File | Action | Description |
|------|--------|-------------|
| `src/app/(dashboard)/drivers/page.tsx` | NEW | Drivers page route |
| `src/actions/drivers.ts` | NEW | Server actions with Zod E.164 validation |
| `src/hooks/useDrivers.ts` | NEW | TanStack Query hooks for driver CRUD |
| `src/components/features/drivers/DriverManagement.tsx` | NEW | Full CRUD UI with table, dialogs, status dropdown |
| `src/components/ui/dialog.tsx` | NEW | shadcn dialog component |
| `src/components/ui/switch.tsx` | NEW | shadcn switch component |
| `src/components/ui/badge.tsx` | NEW | shadcn badge component |

### Completion Notes
- All acceptance criteria verified:
  - AC1: Add driver creates record with status 'offline', UI updates immediately
  - AC2: Status toggle via dropdown updates eligibility for auto-assignment
  - AC3: Edit dialog allows phone number updates with E.164 validation
  - AC4: Delete with confirmation dialog removes driver from system
- Build passes with no errors
