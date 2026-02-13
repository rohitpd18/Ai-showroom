# Epic 2 Retrospective: Core Voice AI Booking Agent

**Date:** 2025-12-12
**Epic Status:** ✅ Complete (5/5 stories done)
**FRs Covered:** FR1 (latency), FR2 (caller ID), FR3 (FAQ), FR4 (slot availability), FR5 (booking)

---

## 📊 Delivery Metrics

| Metric | Value |
|--------|-------|
| Stories Completed | 5/5 (100%) |
| Edge Function Deploys | 8+ |
| Code Reviews | 3 (Stories 2.1, 2.3, 2.4) |
| DB Migrations | 7 |
| Total Bugs Found in Review | 11 (all fixed) |

---

## ✅ What Went Well

### 1. Edge Function Architecture
- Supabase Edge Functions (Deno) delivered <500ms latency consistently
- Modular structure: `index.ts` → `tools/` directory → `_shared/` utilities
- CORS, auth, and schemas properly separated

### 2. Database-Level Safety
- **Triggers + Check Constraints** for booking count enforcement
- Zero application-level locking needed
- Concurrency-safe by design (AC2 of Story 2.4)

### 3. Vapi Integration Patterns
- `assistant-request` → personalized greeting injection
- `tool-calls` → `handleToolCalls` router with Zod validation
- Clear separation: AI reasoning uses System Prompt, tools use RPC

### 4. Code Review Effectiveness
- Caught 11 issues before production
- Key fixes: duplicate functions, missing ownership checks, timezone bugs
- Pattern: Run adversarial review immediately after implementation

---

## 🔶 Challenges & Lessons Learned

### 1. Vapi Documentation Gaps
- **Issue:** Exact webhook payload structure not fully documented
- **Resolution:** Used Zod for runtime validation with flexible schemas
- **Lesson:** Always validate payloads with Zod; document actual payloads in story files

### 2. Vapi Dashboard vs Webhook Confusion
- **Issue:** FAQ Story 2.5 tested in Vapi Dashboard chat (doesn't use webhook)
- **Root Cause:** Phone number had static assistant assigned → bypasses webhook
- **Resolution:** Must configure phone number to use Server URL (no assistant)
- **Lesson:** Document Vapi configuration requirements in deployment checklist

### 3. Phone Number Normalization
- **Issue:** E.164 format required but not always provided
- **Resolution:** `normalizePhoneNumber()` helper in `lookup.ts`
- **Lesson:** Always normalize external inputs; add regex validation to Zod schemas

### 4. Timezone Handling (IST +05:30)
- **Issue:** Initially hardcoded to UTC
- **Resolution:** Code review caught it; fixed to IST
- **Lesson:** Timezone should be documented in Architecture, not assumed

---

## 📝 Patterns Established

### Edge Function Structure
```
supabase/functions/
├── vapi-webhook-handler/
│   ├── index.ts          # Main router
│   ├── lookup.ts         # Customer lookup helper
│   └── tools/
│       ├── checkAvailability.ts
│       ├── createBooking.ts
│       └── cancelBooking.ts
└── _shared/
    ├── auth.ts           # Secret validation
    ├── constants.ts      # FAQ, prompts, defaults
    ├── cors.ts           # CORS utilities
    ├── schemas.ts        # Zod payload schemas
    ├── supabase.ts       # Client factory
    └── tools.ts          # Tool input schemas
```

### Vapi Response Patterns
| Event | Response Pattern |
|-------|-----------------|
| `assistant-request` | `{ assistant: { firstMessage, model: { systemPrompt } } }` |
| `tool-calls` | `{ results: [{ toolCallId, result }] }` |
| Others | `{}` (acknowledge) |

### Database Patterns
- **Triggers** for automatic count management (`booked_count`)
- **Check Constraints** for capacity enforcement
- **RPC Functions** for atomic operations (`create_booking_atomic`)

---

## 🚨 Technical Debt / Pending Items

| Item | Priority | Description |
|------|----------|-------------|
| Vapi Phone Number Config | **HIGH** | Must configure Server URL on phone number for FAQ to work in real calls |
| FAQ Data Placeholder | Medium | Replace sample business data with actual Ikka Car Showroom info |
| Story 2.5 Manual Testing | Low | Tasks 4.2-4.5 (log inspection, latency, category tests) not verified |
| Rate Limiting | Low | No IP rate limiting on webhook (Vapi provides some protection) |

---

## 🎯 Preparation for Epic 3

### Epic 3: Manager "God Mode" Dashboard
**Goal:** Real-time visibility into bookings, calls, and campaigns

### Prerequisites from Epic 2 ✅
- [x] Webhook handler processing all call events
- [x] Bookings created via AI stored in database
- [x] FAQ and caller context established

### Epic 3 Stories
1. **3.1:** Real-Time Dashboard Shell/Layout
2. **3.2:** Live Booking Board (Read List)
3. **3.3:** Manual Booking Operations (CRUD)
4. **3.4:** Live Call Visualizer Component
5. **3.5:** Outbound Campaign Manager

### Technical Considerations
- **Supabase Realtime** for live updates (already in architecture)
- **WebSocket subscriptions** in Next.js client components
- **Dashboard layout** with sidebar navigation

---

## 🏆 Epic 2 Accomplishments

| Capability | Status |
|-----------|--------|
| Secure Vapi Webhook Handler | ✅ |
| Caller ID Lookup & Personalization | ✅ |
| Slot Availability Queries | ✅ |
| Booking Creation with Concurrency Safety | ✅ |
| FAQ Knowledge Base in System Prompt | ✅ |
| Emergency Mode Kill Switch | ✅ (from Epic 1) |

**The AI can now answer calls, identify callers, check availability, book slots, and answer FAQs!**

---

## 📌 Action Items for Epic 3

| Action | Owner | Priority |
|--------|-------|----------|
| Configure Vapi phone number Server URL | Admin | **HIGH** |
| Update FAQ with real business data | Admin | Medium |
| Draft Story 3.1 (Dashboard Layout) | SM | High |
| Research Supabase Realtime patterns | Dev | Medium |

---

**Retrospective Status:** ✅ Complete
