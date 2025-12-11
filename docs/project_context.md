---
project_name: 'AI Showroom'
user_name: 'Rohit'
date: '2025-12-11'
sections_completed: ['technology_stack', 'language_rules', 'framework_rules', 'testing_rules', 'quality_rules', 'workflow_rules', 'anti_patterns']
status: 'complete'
rule_count: 15
optimized_for_llm: true
---

# Project Context for AI Agents

_This file contains critical rules and patterns that AI agents must follow when implementing code in this project. Focus on unobvious details that agents might otherwise miss._

---

- **Framework:** Next.js 14.x (App Router)
- **Language:** TypeScript 5.x (Strict Mode)
- **Runtime:** Node.js 20.x (Dev) / Supabase Edge Runtime (Prod Critical Paths)
- **Styling:** Tailwind CSS 3.x + shadcn/ui
- **Database/Auth:** Supabase (PostgreSQL 16)
- **State Management:** TanStack Query v5 (Server State)
- **Validation:** Zod 3.x
- **Voice AI:** Vapi.ai SDK
- **Package Manager:** npm

## Critical Implementation Rules

### Language-Specific Rules (TypeScript)

- **Strict Types:** ALL types must be explicit. No `any`. Use `unknown` if flexible type is needed.
- **DTO Sharing:** Edge Functions and Client must share Zod schemas from `supabase/functions/_shared`.
- **Async:** Always handle async/await errors with `try/catch` or `.catch()`.

### Framework-Specific Rules (Next.js & Supabase)

- **No Fetch:** NEVER use `fetch` directly in components. encapsulating all data fetching in custom hooks using `useQuery` or `useMutation`.
- **Server Actions:** Use Server Actions ONLY for mutations (POST/PUT/DELETE) and dashboard data.
- **Edge Functions:** Use Edge Functions for ALL Voice AI webhooks and high-concurrency logic.
- **Client Components:** Push Client Components down the tree. Keep pages as Server Components (RSC) where possible.

### Code Quality & Style Rules

- **Naming:** `PascalCase` for Components, `camelCase` for functions/vars, `snake_case` for DB columns.
- **Shadcn:** `render_diffs` MUST be used when modifying `components/ui`.
- **DB Types:** Always generate types from Supabase schema. Do not manually type DB rows.

### Critical Don't-Miss Rules

- **Anti-Pattern:** Do NOT put secret keys in Client Components.
- **Anti-Pattern:** Do NOT use Vercel Serverless Functions for Vapi Webhooks (Use Supabase Edge).
- **Edge Case:** Vapi webhooks must return 200 OK even on error to prevent call drop.

---

## Usage Guidelines

**For AI Agents:**

- Read this file before implementing any code
- Follow ALL rules exactly as documented
- When in doubt, prefer the more restrictive option
- Update this file if new patterns emerge

**For Humans:**

- Keep this file lean and focused on agent needs
- Update when technology stack changes
- Review quarterly for outdated rules
- Remove rules that become obvious over time

Last Updated: 2025-12-11
