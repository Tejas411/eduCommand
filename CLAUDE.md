# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**EduCommand** is a multi-tenant SaaS platform for K-12 school administration. The full specification is in `eduCommand_PRD-detailed-v1.md`. No implementation exists yet — this repo is pre-code.

## Planned Tech Stack

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS + shadcn/ui
- **Database:** PostgreSQL via Supabase (with Row Level Security)
- **Auth:** Supabase Auth (email/password + magic link)
- **Storage:** Supabase Storage (profile photos, attachments, max 5MB)
- **Hosting:** Vercel (frontend) + Supabase (backend)
- **Email:** Resend (transactional)
- **Charts:** Recharts

## Commands (once scaffolded)

```bash
npm run dev          # Start development server
npm run build        # Production build
npm run lint         # ESLint
npm run type-check   # TypeScript checks (tsc --noEmit)
```

## Planned Folder Structure

```
app/
  (auth)/            # Login, signup, invite acceptance
  (dashboard)/       # All staff-facing routes
  (parent)/          # Parent portal (read-only)
  api/               # ~40 REST API route handlers
components/
  ui/                # shadcn/ui primitives
  layout/            # Sidebar, TopBar, ParentNav
  students/ attendance/ grades/ fees/ notices/ dashboard/
lib/
  supabase/          # client.ts (browser), server.ts (RSC/route handlers)
  auth.ts            # Session helpers, role checks
  email.ts           # Resend helpers
  receipt.ts         # Receipt number generation
  utils.ts           # cn(), formatDate(), etc.
types/
  index.ts           # All shared TypeScript interfaces
supabase/migrations/ # SQL migration files
```

## Architecture: Multi-Tenancy

Every table (except `schools` and `users`) has a `school_id` FK. **Row Level Security (RLS) enforces tenant isolation at the DB layer** — never bypass RLS or rely solely on application-layer filtering.

Roles (stored in `user_profiles.role`): `super_admin`, `school_admin`, `teacher`, `staff`, `parent`.

All API routes must perform server-side role checks — not just client-side gating.

## Key Data Patterns

- **Soft deletes:** Students and staff are never hard-deleted; use `is_active = false`
- **Unique constraints are per-tenant:** e.g., `admission_number` is unique per `school_id`, not globally
- **Automatic profile creation:** A Supabase auth trigger auto-creates a `user_profile` row on signup
- **Parent isolation:** Parents can only access data for their linked children via `parent_student_links`

## Supabase Client Usage

Use `lib/supabase/client.ts` for browser/client components and `lib/supabase/server.ts` for Server Components and API route handlers. Never import the wrong client for the context.

## API Design

All API routes live under `app/api/`. They are Next.js Route Handlers (serverless). No separate backend. Response format follows REST conventions with appropriate HTTP status codes.
