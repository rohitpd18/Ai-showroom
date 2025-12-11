# System-Level Test Design

## Testability Assessment

- **Controllability**: **PASS**
    - **Database**: Supabase provides full control for seeding/resetting state via `supabase db reset` and migrations.
    - **API**: Edge Functions are stateless and verifiable via standard HTTP tests.
    - **Constraint**: Vapi.ai (Voice AI) is an external "black box". We must implement a "Mock Vapi" webhook generator to test our backend logic without making real phone calls.

- **Observability**: **CONCERNS**
    - **Logs**: Standard Supabase logs are available, but we lack a centralized tracing ID to correlate a Vapi call -> Edge Function -> Database update -> Dashboard WebSocket event.
    - **Mitigation**: Implement a `call_id` or `trace_id` that is passed through all layers.

- **Reliability**: **PASS**
    - **Determinism**: Logic is database-centric (Postgres), which is transactional and consistent.
    - **Isolation**: Row Level Security (RLS) policies allow for multi-tenant testing if needed, though we will likely use dedicated test-data-per-run.

## Architecturally Significant Requirements (ASRs)

These requirements drive our testing strategy:

1.  **Voice Latency < 500ms (NFR1)** [High Risk]
    - **Challenge**: Standard functional tests won't catch latency regression.
    - **Strategy**: Dedicated **k6 performance tests** targeting the Vapi-Webhook Edge Function.

2.  **Real-Time Dashboard Updates (NFR2)** [Medium Risk]
    - **Challenge**: Verifying WebSocket updates in CI is flaky.
    - **Strategy**: Playwright E2E tests using multiple browser contexts (Driver User performing action in Context A, Manager User verifying update in Context B).

3.  **Emergency "Kill Switch" (FR20)** [Critical Safety]
    - **Challenge**: Must work 100% of the time during outage.
    - **Strategy**: Specialized P0 Integration Test suite specifically for failure modes.

## Test Levels Strategy

Given the "AI Showroom" architecture (Next.js + Supabase + Edge):

- **Unit Testing: 30%**
    - Focus: Business logic classes, Helper functions, Zod schema validation.
    - Tool: Vitest.

- **Integration Testing: 50% (Primary Focus)**
    - Focus: Server Actions, Edge Functions, RLS Policy checks, Database Triggers.
    - Rationale: Most "logic" lives in the interaction between Next.js and Postgres.
    - Tool: Vitest with Supabase Local (Test Containers or Local Stack).

- **E2E Testing: 20%**
    - Focus: "Happy Paths" (Booking Flow), Real-time sync, Vapi Handshake.
    - Rationale: UI is a thin wrapper; heavy testing here is brittle.
    - Tool: Playwright.

## NFR Testing Approach

- **Security**:
    - **RLS Verification**: Automated tests trying to access data with wrong roles (e.g., "Driver tries to read full Customer PII").
    - **Auth**: Playwright tests for Login/Redirects.

- **Performance**:
    - **k6** scripts to load test the `check_availability` and `create_booking` Edge Functions.

- **Reliability**:
    - **Chaos Testing**: Simulate Vapi webhook failures or delays to ensure system fails gracefully (e.g., returns fallback context).

## Test Environment Requirements

1.  **Local Dev**: `supabase start` running locally.
2.  **CI Environment**: GitHub Actions with Supabase CLI installed.
3.  **Vapi Mock Host**: A simple service or mock handler to simulate incoming voice webhooks during E2E runs.

## Testability Concerns

1.  **Vapi Cost/Rate Limits**: Running real E2E tests against Vapi API might be expensive or hit rate limits.
    - *Recommendation*: Use Vapi "Mock" mode or strictly simulate webhooks for 90% of tests.
2.  **Audio Validation**: We cannot easily automated-test the *quality* of the AI voice response.
    - *Recommendation*: Manual "Dogfooding" sessions for Voice Quality Assurance (VQA).

## Recommendations for Sprint 0

1.  Setup `vitest` + `supabase` local testing harness.
2.  Create a `VapiWebhookBuilder` helper class to generate valid mock payloads for tests.
3.  Implement `trace_id` logging across Edge Functions.

## Quality Gate Criteria for Implementation Readiness

To pass the "Solutioning" phase, we must have:

1.  **Test Harness**: `vitest` and `supabase` local environment running.
2.  **Mock Strategy**: Validated prototype of "Vapi Mock".
3.  **CI Pipeline**: GitHub Action that runs `vitest` on PRs.
4.  **Performance Baseline**: Initial k6 test showing <200ms Edge Function latency (excluding Vapi overhead).
