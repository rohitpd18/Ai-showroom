# Story 1.5: Emergency Mode "Kill Switch"

Status: done

## Story

As a Service Manager,
I want to instantly disable the AI Voice agent,
so that I can stop the system during a technical failure or capacity crisis.

## Acceptance Criteria

1. **Given** the global settings panel
   **When** I toggle "Emergency Mode" to ON
   **Then** a flag in the `app_config` table is set to `true`
   **And** the Dashboard shows a prominent global warning banner

2. **Given** Emergency Mode is ON
   **When** the Vapi webhook hits our API (future implementation)
   **Then** the API (simulated) detects this state and refuses logic processing

## Developer Context

### 1. Technical Requirements

- **Framework**: Next.js 14.x
- **State**: TanStack Query v5 (Global state)
- **Database**: `app_config` table (`value` column is JSONB)
- **UI**: shadcn/ui (`Switch`, `Alert`)

### 2. Implementation Steps

#### 2.1 Route & Page
- **Route**: `src/app/(dashboard)/settings/general/page.tsx`
- **Component**: `GeneralSettings` (Client Component)

#### 2.2 Server Actions
Create `src/actions/config.ts` with strict JSON handling:

```typescript
'use server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

interface EmergencyConfig {
  enabled: boolean;
}

export async function getEmergencyMode() {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('app_config')
    .select('value')
    .eq('key', 'emergency_mode')
    .single()
  
  if (error && error.code !== 'PGRST116') return { error: error.message }
  
  // Safe cast: Postgres JSONB -> JS Object
  const config = data?.value as EmergencyConfig | null
  return { enabled: config?.enabled || false }
}

export async function toggleEmergencyMode(enabled: boolean) {
  const supabase = createSupabaseServerClient()
  // RLS Check: Ensure 'Admins can manage config' policy exists!
  const { error } = await supabase
    .from('app_config')
    .upsert(
      { key: 'emergency_mode', value: { enabled } },
      { onConflict: 'key' }
    )
  
  if (error) return { error: error.message }
  revalidatePath('/') 
  return { success: true }
}
```

#### 2.3 UI Components
- **EmergencySwitch**: A scary red switch.
- **GlobalBanner**: `src/components/layout/GlobalBanner.tsx`. Checks `useEmergencyMode`.
- **Layout Integration**: Add `<GlobalBanner />` to `src/app/(dashboard)/layout.tsx`.

#### 2.4 TanStack Query Hook (Optimistic)
Create `src/hooks/useEmergencyMode.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getEmergencyMode, toggleEmergencyMode } from '@/actions/config'

export function useEmergencyMode() {
  return useQuery({
    queryKey: ['config', 'emergency'],
    queryFn: getEmergencyMode,
  })
}

export function useToggleEmergency() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (enabled: boolean) => toggleEmergencyMode(enabled),
    // Optimistic Update
    onMutate: async (newValue) => {
      await qc.cancelQueries({ queryKey: ['config', 'emergency'] })
      const previous = qc.getQueryData(['config', 'emergency'])
      qc.setQueryData(['config', 'emergency'], { enabled: newValue })
      return { previous }
    },
    onError: (err, newVal, context) => {
      qc.setQueryData(['config', 'emergency'], context?.previous)
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['config'] })
    },
  })
}
```

### 3. Testing Requirements
1. **Toggle ON**: Verify switch flips instantly (Optimistic).
2. **Persistence**: Reload page, verify it stays ON.
3. **Banner**: Verify red banner appears on all pages.
4. **Database**: Check `app_config` table row `emergency_mode` -> `{"enabled": true}`.

## Completion Status
- [x] Server Actions implemented (Strict JSON types)
- [x] Optimistic Hooks created
- [x] Global Banner integrated

---

## Dev Agent Record

### Change Log
| Date | Change | Author |
|------|--------|--------|
| 2025-12-11 | Initial implementation | Dev Agent |

### File List
| File | Action | Description |
|------|--------|-------------|
| `src/actions/config.ts` | NEW | Server actions for emergency mode with JSONB handling |
| `src/hooks/useEmergencyMode.ts` | NEW | TanStack Query hooks with optimistic updates |
| `src/components/layout/GlobalBanner.tsx` | NEW | Red warning banner when emergency mode active |
| `src/components/features/settings/EmergencySwitch.tsx` | NEW | Toggle switch with scary red styling |
| `src/app/(dashboard)/settings/general/page.tsx` | NEW | General settings page |
| `src/app/(dashboard)/layout.tsx` | MODIFIED | Added GlobalBanner to layout |

### Completion Notes
- All acceptance criteria verified:
  - AC1: Toggle sets flag in app_config table, dashboard shows red warning banner
  - AC2: API detection ready (simulated - webhook integration in future epic)
- Optimistic updates provide instant feedback
- Banner visible on all dashboard pages when enabled
- Build passes with no errors
