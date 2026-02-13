# Supabase Edge Functions

This directory contains Deno-based Edge Functions deployed to Supabase.

## Functions

### vapi-webhook-handler

Handles incoming webhooks from Vapi.ai voice platform.

**Endpoint:** `https://<project-ref>.supabase.co/functions/v1/vapi-webhook-handler`

**Features:**
- CORS preflight support
- `x-vapi-secret` header validation
- Emergency mode detection (returns fallback response when active)
- Event routing for Vapi webhook types

## Environment Variables

### Required Secrets (Supabase Dashboard → Edge Functions → Secrets)

| Variable | Purpose | How to Set |
|----------|---------|------------|
| `VAPI_WEBHOOK_SECRET` | Secret for validating incoming Vapi webhooks | Set in Vapi Dashboard → Server URL → Authentication |

### Auto-Injected Variables

These are automatically available in Edge Functions:

| Variable | Purpose |
|----------|---------|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key for bypassing RLS |

## Local Development

### Prerequisites

1. Install Supabase CLI: `npm install -g supabase`
2. Link to your project: `supabase link --project-ref <project-ref>`
3. Create `.env.local` for local secrets:

```bash
VAPI_WEBHOOK_SECRET=your-secret-here
```

### Running Locally

```bash
# Start the Edge Functions server
supabase functions serve --env-file supabase/.env.local

# In another terminal, test with curl
curl -X POST http://localhost:54321/functions/v1/vapi-webhook-handler \
  -H "Content-Type: application/json" \
  -H "x-vapi-secret: your-secret-here" \
  -d '{"type": "assistant-request", "call": {"id": "test-123"}}'
```

### Testing with Vapi

1. Install Vapi CLI: `npm install -g @vapi-ai/cli`
2. Start ngrok tunnel: `ngrok http 54321`
3. Set the ngrok URL in Vapi Dashboard as Server URL
4. Run: `vapi listen` to receive live webhook events

## Deployment

```bash
# Deploy a single function
supabase functions deploy vapi-webhook-handler

# Deploy all functions
supabase functions deploy
```

### Setting Secrets in Production

```bash
supabase secrets set VAPI_WEBHOOK_SECRET=your-production-secret
```

Or via Supabase Dashboard:
1. Go to Project Settings → Edge Functions
2. Click "Manage secrets"
3. Add `VAPI_WEBHOOK_SECRET`

## Shared Utilities

Located in `_shared/`:

| File | Purpose |
|------|---------|
| `auth.ts` | Vapi secret validation and security logging |
| `cors.ts` | CORS headers and response helpers |
| `schemas.ts` | Zod schemas for Vapi webhook payloads |
| `supabase.ts` | Supabase client factory with emergency mode check |

## Testing

### Security Testing

```bash
# Test missing secret (should return 401)
curl -X POST http://localhost:54321/functions/v1/vapi-webhook-handler \
  -H "Content-Type: application/json" \
  -d '{"type": "assistant-request"}'

# Test invalid secret (should return 401)
curl -X POST http://localhost:54321/functions/v1/vapi-webhook-handler \
  -H "Content-Type: application/json" \
  -H "x-vapi-secret: wrong-secret" \
  -d '{"type": "assistant-request"}'
```

### Emergency Mode Testing

1. Set `emergency_mode` to `true` in `app_config` table
2. Send an `assistant-request` webhook
3. Verify fallback response is returned

### Latency Measurement

Check Edge Function logs for latency metrics:
```
[vapi-webhook] Response latency: <X>ms
```

Target: <500ms (excluding DB queries)
