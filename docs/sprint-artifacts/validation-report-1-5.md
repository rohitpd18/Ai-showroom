# Validation Report: Story 1.5

**Document:** `docs/sprint-artifacts/1-5-emergency-mode-kill-switch.md`
**Date:** 2025-12-11

## Summary
- **Critical Issues:** 1
- **Enhancements:** 2

## Critical Issues (Must Fix)

### 1. JSON Type Handling
- **Requirement:** Schema defines `app_config.value` as `jsonb` (from Story 1.1).
- **Issue:** The Server Action `getEmergencyMode` tries to access `data?.value?.enabled`.
- **Detail:** Supabase/PostgREST returns JSON columns as object/any, but TypeScript might complain or runtime might behave unexpectedly if `value` is null or structured differently.
- **Fix:** Add runtime validation or strict type assertion for the JSON structure: `value: { enabled: boolean }`.

## Enhancement Opportunities

### 2. RLS Policy Verification
- **Issue:** Story 1.5 relies on being able to UPDATE `app_config`.
- **Check:** Story 1.2 added "Admins can manage config".
- **Recommendation:** Explicitly mention verifying that the policy allows UPDATE/INSERT forAuthenticated users to prevent 403 errors.

### 3. Optimistic Updates
- **Issue:** Toggling the kill switch should feel instant.
- **Recommendation:** Add `onMutate` optimistic update to `useToggleEmergency` hook in the story.

## Validation Result
**Status:** ⚠ PARTIAL PASS
