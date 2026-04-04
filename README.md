# EduCommand

A multi-tenant SaaS platform for K-12 school administration. Each school gets an isolated workspace where staff manage students, attendance, exams, fees, and communication — and parents access a read-only portal for their child's data.

---

## How It Works

### Multi-Tenancy

Every school that signs up creates a tenant. A `schools` table holds the tenant record, and **every other table carries a `school_id` foreign key**. Supabase Row Level Security (RLS) policies enforce this at the database layer — a query from School A can never accidentally return School B's data, even if application-level filtering is skipped.

### Authentication & Roles

Auth is handled by Supabase Auth (email + password). On signup, the API route creates a `user_profiles` row explicitly (using the service role client) linked to the new auth user, stamped with their `school_id` and `role`.

There are five roles with increasing privilege:

| Role | What they can do |
|---|---|
| `super_admin` | Full access, created at school signup |
| `school_admin` | Manage all school data, invite staff/parents |
| `teacher` | Mark attendance, enter grades, post notices |
| `staff` | Record fee payments, view student data |
| `parent` | Read-only access to their own child's data |

Role checks happen **server-side** in every API route via `lib/auth.ts:requireAuth()`. Client-side role gating is only cosmetic (hiding buttons) — it is never the security boundary.

### Request Flow

```
Browser
  │
  ├─► Next.js Middleware (middleware.ts)
  │     • Refreshes Supabase session cookie
  │     • Redirects unauthenticated users to /login
  │     • Redirects parents away from /dashboard and vice versa
  │
  ├─► Page (Server Component)
  │     • Calls createClient() from lib/supabase/server.ts
  │     • Fetches data directly from Supabase (SSR)
  │     • RLS automatically scopes results to school_id
  │
  └─► API Route Handler (app/api/**/route.ts)
        • Calls requireAuth([...roles]) — returns 401/403 if not allowed
        • Reads/writes Supabase via the server client (inherits user session)
        • RLS enforces tenant isolation at the DB layer
```

### Supabase Clients — Two Separate Files

There are two client factories and it matters which one you use:

- **`lib/supabase/client.ts`** — for `'use client'` components (browser). Uses `createBrowserClient`.
- **`lib/supabase/server.ts`** — for Server Components, Route Handlers, and Server Actions. Uses `createServerClient` with cookie store access. Also exports `createServiceClient()` (service role key, bypasses RLS) used only for admin operations like creating users.

### Parent Isolation

Parents are routed to `/parent/**` exclusively. The middleware redirects any parent who tries to access `/dashboard` back to `/parent`, and vice versa for non-parents. The parent API routes (`/api/parent/**`) verify the `parent_student_links` table before returning any student data — a parent cannot query another child even if they guess the student ID.

### Soft Deletes

Students and staff are never hard-deleted. They have an `is_active` boolean that is set to `false`. All queries filter on `is_active = true` by default, preserving historical records for attendance, grades, and fee payments.

---

## Project Structure

```
educommand/
├── app/
│   ├── (auth)/          # Login, signup, accept-invite (no layout shell)
│   ├── (dashboard)/     # Staff-facing app with sidebar layout
│   │   └── dashboard/
│   │       ├── page.tsx              # Admin dashboard with live metrics
│   │       ├── students/             # Directory, profile, CSV import
│   │       ├── classes/              # Class list, detail (students/subjects/timetable)
│   │       ├── attendance/           # Student and staff attendance marking
│   │       ├── exams/                # Exam list, schedule, grade entry
│   │       ├── fees/                 # Payments, fee structures, student ledger
│   │       ├── notices/              # Notice list, compose (draft/publish)
│   │       ├── events/               # School calendar
│   │       ├── staff/                # Staff directory
│   │       ├── activities/           # Extracurricular activities + enrollments
│   │       ├── timetable/            # Weekly class schedule view
│   │       ├── leave/                # Leave request management
│   │       ├── messages/             # Internal messaging (inbox + compose)
│   │       └── settings/             # School profile + invite staff/parents
│   │
│   ├── (parent)/        # Parent portal with top-nav layout
│   │   └── parent/
│   │       ├── page.tsx    # Summary: child info + quick links
│   │       ├── attendance/ # Child's attendance log + percentage
│   │       ├── grades/     # Grades grouped by exam
│   │       ├── fees/       # Payment history
│   │       ├── activities/ # Enrolled activities + achievements
│   │       └── notices/    # School notices (all + parents audience)
│   │
│   └── api/             # REST route handlers
│       ├── auth/        # signup, invite
│       ├── school/      # GET/PATCH school profile
│       ├── students/    # CRUD + CSV import
│       ├── staff/       # CRUD
│       ├── classes/     # CRUD + enroll + subjects
│       ├── attendance/  # students + staff (upsert by date)
│       ├── exams/       # CRUD + schedule
│       ├── grades/      # bulk upsert + report card
│       ├── timetable/   # slots by class
│       ├── activities/  # CRUD + enroll + achievements
│       ├── fee-structures/
│       ├── fee-payments/   # record payment, auto-generate receipt
│       ├── notices/
│       ├── events/
│       ├── messages/       # inbox + send + mark read
│       ├── leave-requests/ # submit + approve/reject
│       ├── parent/         # scoped child data (attendance, grades, fees, activities)
│       └── dashboard/      # admin metrics, teacher schedule
│
├── components/
│   ├── ui/              # shadcn/ui primitives (Button, Card, Badge, etc.)
│   ├── layout/          # Sidebar, TopBar, ParentNav
│   └── dashboard/       # StatCard
│
├── lib/
│   ├── supabase/        # client.ts (browser), server.ts (SSR + service role), middleware.ts
│   ├── auth.ts          # getProfile(), requireAuth()
│   ├── email.ts         # Resend helpers (invite, notice emails)
│   ├── receipt.ts       # Auto-generated receipt numbers (RCP-YYYYMMDD-XXXXX)
│   └── utils.ts         # cn(), formatDate(), formatCurrency(), gradeFromPercent()
│
├── types/
│   └── index.ts         # All shared TypeScript interfaces
│
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql   # 22 tables
│       └── 002_rls_policies.sql     # RLS policies + auto-profile trigger
│
└── middleware.ts        # Session refresh + route protection
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)
- A [Resend](https://resend.com) account for invite emails (optional for local dev)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, NEXT_PUBLIC_APP_URL

# 3. Run database migrations
# Open your Supabase project → SQL Editor
# Run supabase/migrations/001_initial_schema.sql
# Run supabase/migrations/002_rls_policies.sql
# Then in the SQL editor also run:
#   DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
#   DROP FUNCTION IF EXISTS handle_new_user();

# 4. Start development server
npm run dev
```

Open `http://localhost:3000/signup` to create your first school and Super Admin account.

### Common Commands

```bash
npm run dev          # Start dev server (http://localhost:3000)
npm run build        # Production build
npm run lint         # ESLint
npm run type-check   # TypeScript check without emitting
```

---

## Key Design Decisions

**No separate backend.** All API logic lives in Next.js Route Handlers under `app/api/`. This keeps the codebase in one repo and deploys as a single Vercel project.

**Profile creation is explicit, not triggered.** The `on_auth_user_created` Postgres trigger has been removed. Instead, `/api/auth/signup` and `/api/auth/invite` insert a `user_profiles` row directly using the service role client immediately after creating the auth user. This avoids RLS recursion issues that arise when a trigger fires before the profile row exists.

**RLS is the real security boundary.** Application-level role checks prevent unnecessary DB round-trips, but even if bypassed, RLS policies ensure a user can only read/write rows belonging to their `school_id` and permitted by their role.

**Attendance uses upsert.** Submitting attendance for a class+date upserts on the `(school_id, student_id, date)` unique constraint. Re-submitting the same day overwrites the previous entry cleanly.

**Grades auto-calculate letter grade.** If no `grade_letter` is provided when entering grades, the API computes it from the marks percentage using `lib/utils.ts:gradeFromPercent()`. Teachers can override it manually.

**Fee receipts are auto-generated.** The format is `RCP-YYYYMMDD-NNNNN` (sequential per day). Generated server-side in `lib/receipt.ts` before inserting the payment record.

**CSV student import is idempotent.** Rows are upserted on `(school_id, admission_number)`, so re-uploading the same CSV is safe.
