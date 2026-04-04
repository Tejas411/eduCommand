# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**EduCommand** is a multi-tenant SaaS platform for K-12 school administration. Full spec: `eduCommand_PRD-detailed-v1.md`.

**Tech Stack:** Next.js 14 (App Router) + TypeScript, Tailwind CSS + shadcn/ui, PostgreSQL via Supabase (RLS), Supabase Auth, Resend (email), Recharts.

## Commands

```bash
npm run dev          # Start development server
npm run build        # Production build
npm run lint         # ESLint
npm run type-check   # TypeScript checks (tsc --noEmit)
```

E2E tests use Playwright: `node e2e-full-test.js` (requires dev server running on port 3003).

## Environment

Copy `.env.local.example` to `.env.local` and fill in:
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from Supabase project settings
- `SUPABASE_SERVICE_ROLE_KEY` — for privileged server-side operations (bypasses RLS)
- `RESEND_API_KEY` — transactional email
- `NEXT_PUBLIC_APP_URL` — `http://localhost:3000` locally

## Architecture

### Multi-Tenancy
Every table except `schools` and `users` has a `school_id` FK. **RLS enforces tenant isolation at the DB layer** — never bypass RLS with the service-role client unless explicitly required (e.g., invite flow). Always filter by `profile.school_id` in API routes as a secondary check.

### Routing & Auth
- `middleware.ts` → `lib/supabase/middleware.ts`: refreshes session on every request, redirects unauthenticated users to `/login`, enforces that `parent` role can only access `/parent/*` routes (and vice versa). **`/api/` routes are exempted from the login redirect** so they return proper 401 JSON instead of a redirect.
- `(auth)/` — login, signup, invite acceptance (public paths)
- `(dashboard)/` — all staff-facing routes; uses `Sidebar` layout
- `(parent)/` — parent portal (read-only); uses `ParentNav` layout
- `app/api/` — ~40 Next.js Route Handlers (no separate backend)

### API Route Pattern
Every route handler follows this pattern:
```ts
const { profile, error } = await requireAuth(['school_admin', 'teacher'])
if (error) return error  // returns 401/403 automatically

const supabase = await createClient()  // scoped to authenticated user (RLS applies)
// always filter: .eq('school_id', profile.school_id)
```

Use `lib/supabase/server.ts` `createClient()` in Server Components and API routes. Use `lib/supabase/client.ts` `createClient()` in Client Components. Never mix them.

**`TopBar` is a `'use client'` component** — it fetches the user profile using the browser Supabase client. Do not import `lib/supabase/server` (which uses `next/headers`) from any component marked `'use client'`; this will cause a build error.

Use `createServiceClient()` (service role, bypasses RLS) only for operations that legitimately need elevated privilege — currently only the invite/signup flow.

### Role Hierarchy
Stored in `user_profiles.role`: `super_admin` > `school_admin` > `teacher` > `staff` > `parent`.

Helper functions in `lib/auth.ts`:
- `requireAuth(roles?)` — guards API routes, returns `{ profile, error }`
- `isAdmin(role)` — `super_admin` or `school_admin`
- `isTeacherOrAbove(role)` — teachers and admins

### Database Conventions
- Soft deletes on students/staff: use `is_active = false`, never hard delete
- Unique constraints are **per-tenant**: e.g., `admission_number` is `UNIQUE (school_id, admission_number)`
- `user_profiles` is created **manually** in API routes — the `on_auth_user_created` trigger and `handle_new_user()` function have been dropped. Signup (`/api/auth/signup`) and invite (`/api/auth/invite`) both insert into `user_profiles` explicitly after creating the auth user via the service role client.
- Receipt numbers generated via `lib/receipt.ts`

### RLS Helper Functions (Critical)
`get_my_school_id()` and `get_my_role()` in `002_rls_policies.sql` **must have `SECURITY DEFINER`**. Without it, these functions query `user_profiles` under the invoker's context, which triggers the RLS policies that call the same functions — causing infinite recursion and returning NULL for all RLS checks (blank dashboards, no data).

### Dialog Component Pattern
Action buttons that create records use a separate `*Dialog.tsx` client component alongside the server page, following the `AddStudentDialog` pattern:
- The dialog client component handles `useState`, form submission via `fetch`, and `router.refresh()`
- The server page imports the dialog and renders it inside the `isAdmin` check
- Page files stay as Server Components; only the dialog is `'use client'`

### Supabase Migrations
Run migrations in order via Supabase SQL editor:
1. `supabase/migrations/001_initial_schema.sql` — all tables
2. `supabase/migrations/002_rls_policies.sql` — RLS policies and helper functions

After running migrations, also execute:
```sql
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user();
```
The trigger has been replaced by explicit profile inserts in the API routes.

### Types
All shared TypeScript interfaces are in `types/index.ts`. Add new types there rather than co-locating with components or routes.
