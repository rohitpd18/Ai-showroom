# Story 1.2: Admin Authentication & RLS Setup

Status: done

## Story

As a Service Manager (Admin),
I want to log in securely to the dashboard,
so that unauthorized users cannot access sensitive customer data.

## Acceptance Criteria

1. **Given** the login page
   **When** I enter valid Admin credentials
   **Then** I am redirected to the `/dashboard` route
   **And** a secure session cookie is set

2. **Given** an unauthenticated user
   **When** they attempt to access `/dashboard/*`
   **Then** they are redirected to `/login`

3. **Given** the database RLS policies
   **When** an Admin queries the `bookings` table
   **Then** they can perform SELECT, INSERT, UPDATE, DELETE operations

## Developer Context

### 1. Technical Requirements

- **Framework**: Next.js 14.x (App Router)
- **Auth**: Supabase Auth (`@supabase/ssr` package)
- **Styling**: Tailwind CSS + shadcn/ui (`card`, `input`, `button`, `label`)
- **Database**: Supabase RLS Policies

### 2. Implementation Steps

#### 2.1 Supabase Client Factory (CRITICAL)
Create client factories before anything else:

**`src/lib/supabase/server.ts`:**
```typescript
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function createSupabaseServerClient() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return cookieStore.get(name)?.value },
        set(name: string, value: string, options: CookieOptions) {
          cookieStore.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          cookieStore.set({ name, value: '', ...options })
        },
      },
    }
  )
}
```

**`src/lib/supabase/client.ts`:**
```typescript
import { createBrowserClient } from '@supabase/ssr'

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

#### 2.2 Auth Middleware
Create `src/middleware.ts`:
- Use `updateSession` pattern from `@supabase/ssr`
- **Protect**: `/dashboard/*`
- **Public**: `/login`, `/auth/*`, `/api/webhooks/*`

#### 2.3 Auth Callback
Create `src/app/auth/callback/route.ts` for OAuth code exchange.

#### 2.4 Login UI & Actions
- **Route**: `src/app/(auth)/login/page.tsx`
- **Components**: shadcn `Card`, `Input`, `Button`
- **Actions**: `src/app/(auth)/login/actions.ts`

```typescript
// actions.ts
'use server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function login(formData: FormData) {
  const supabase = createSupabaseServerClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  })
  if (error) {
    return { error: error.message } // Return error for UI display
  }
  redirect('/dashboard')
}

export async function logout() {
  const supabase = createSupabaseServerClient()
  await supabase.auth.signOut()
  redirect('/login')
}
```

**Error Handling:** Use `toast.error(result.error)` or display inline error message when `login()` returns an error object.

#### 2.5 RLS Policies (SQL)
Create `supabase/migrations/20251211000001_auth_rls.sql`:

```sql
create policy "Admins can do everything on bookings"
  on bookings for all to authenticated
  using (true) with check (true);

create policy "Admins can manage drivers"
  on drivers for all to authenticated
  using (true) with check (true);

create policy "Admins can manage slots"
  on service_slots for all to authenticated
  using (true) with check (true);

create policy "Admins can manage config"
  on app_config for all to authenticated
  using (true) with check (true);
```

### 3. Testing Requirements

1. Create `admin@example.com` in Supabase Dashboard.
2. Go to `/dashboard` -> Verify redirect to `/login`.
3. Enter wrong password -> Verify error message appears.
4. Enter correct password -> Verify redirect to `/dashboard`.
5. Click Logout -> Verify redirect to `/login`.

## Completion Status
- [x] Supabase client factory created
- [x] Middleware implemented
- [x] Login Page UI created
- [x] Logout action implemented
- [x] RLS Policies applied

## File List
- `src/lib/supabase/server.ts`
- `src/lib/supabase/client.ts`
- `src/lib/supabase/middleware.ts`
- `src/middleware.ts`
- `src/app/auth/callback/route.ts`
- `src/app/(auth)/login/page.tsx`
- `src/app/(auth)/login/actions.ts`
- `src/app/(dashboard)/layout.tsx`
- `src/app/(dashboard)/page.tsx`
- `src/app/api/auth/logout/route.ts`
- `src/components/ui/card.tsx`
- `src/components/ui/input.tsx`
- `src/components/ui/button.tsx`
- `src/components/ui/label.tsx`
- `supabase/migrations/20251211000001_auth_rls.sql`
- `.env.example`
- `package.json`
- `package-lock.json`

## Dev Agent Record

### Implementation Notes
- Created Supabase client factories using `@supabase/ssr` pattern for Next.js 14 App Router.
- Server client uses `cookies()` from `next/headers` with async handling for Next.js 14.
- Middleware helper (`middleware.ts`) refreshes session on every request.
- Login page uses Server Actions for form submission with inline error display.
- Dashboard layout implements auth guard - redirects to `/login` if no user.
- RLS policies grant full access to all authenticated users (admins).
- Added `.env.example` for Supabase configuration reference.

### Testing Notes
To test this story:
1. Create `.env.local` with your Supabase credentials
2. Run `supabase db push` or apply migrations via Supabase Dashboard
3. Create admin user in Supabase Auth
4. Test login/logout flow via `/login`

## Change Log
- 2025-12-11: Implemented Supabase auth with SSR cookies, login UI, protected dashboard layout, and RLS policies.

## Status history
- 2025-12-11: Ready for Review

