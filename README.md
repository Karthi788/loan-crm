# LoanFlow CRM

A full-stack loan sales & call-centre CRM built with **Next.js 14 (App Router)**,
**TypeScript**, **Prisma** and **PostgreSQL (Supabase-ready)**. It covers the whole
lead-to-disbursal journey: lead import & distribution, staff calling queues,
follow-ups, document verification, bank/scheme management, loan applications,
targets, reporting and a mobile admin UI.

---

## Feature overview

### Admin
- **Dashboard** – today's calls vs target, interested leads, pending/overdue
  follow-ups, approved/disbursed amounts, application stage breakdown and a staff
  leaderboard.
- **Leads** – search, filter, paginate, manual add, CSV/XLSX import with preview,
  validation and duplicate detection (in-file + database), sample CSV download,
  manual assignment and automatic equal distribution.
- **Distribution** – auto-distribute unassigned `NEW` leads round-robin across
  active staff (least-loaded first) and reassign assigned-but-never-called leads.
- **Employees & access** – create staff/admin accounts, activate/deactivate
  (invalidates live sessions via `sessionVersion`) and reset passwords.
- **Targets** – per-staff daily call targets for any date, with a bulk "apply to
  all" action.
- **Customers** – read-only 360° view of every lead: contact details, call
  history, pending follow-ups, applications and documents.
- **Follow-ups** – company-wide queue grouped by overdue / today / upcoming,
  filterable by staff, with one-click completion.
- **Documents** – review uploads, verify, reject with a required reason, and open
  files through short-lived signed URLs.
- **Banks & schemes** – manage partner banks and loan schemes (rate, amount range,
  tenure, processing fee and required document checklist).
- **Applications** – create applications, enforce a status state machine, verify
  required documents before submission, and record approvals/disbursals/rejections
  with a full status history.
- **Reports** – date-range operational metrics (calls, leads, applications,
  follow-ups, approvals/disbursals, staff performance) plus **CSV export** for
  leads, calls, applications, follow-ups and staff performance.

### Staff
- **Today** – IST-aware calling queue with daily target progress, tap-to-call
  (`tel:`), quick outcome/remarks/follow-up/status logging and automatic next-lead
  flow.
- **My leads**, **Interested / Not interested** lists.
- **Follow-ups** – overdue / today / upcoming, call and mark done.
- **Documents** – upload PDF/JPG/PNG (max 4 MB) against a lead or application.
- **Applications** – create and track their own applications.
- **Performance** – 30-day call volume and outcome breakdown.

### Mobile admin
`/mobile/admin` is a phone-framed admin experience with **full action parity**
against the desktop admin: dashboard, leads (import/assign/distribute), distribution,
employees, targets, customers, follow-ups, documents, banks, applications and
reports/CSV export.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 14 App Router + React 18 + TypeScript |
| Styling | Tailwind CSS |
| Data | Prisma ORM + PostgreSQL (Supabase compatible) |
| Auth | JWT in an httpOnly cookie (`jose`) + `bcryptjs` passwords |
| File storage | Supabase Storage (server-only service role key) |
| Charts | Recharts |
| Import/export | PapaParse (CSV), SheetJS (XLSX), native CSV export |
| Validation | Zod |
| Tests | Vitest |

---

## Project structure

```
prisma/
  schema.prisma        # All models, enums and indexes
  seed.ts              # Deterministic demo data (users, leads, calls, apps...)
src/
  app/
    (admin)/admin/     # Desktop admin pages
    (staff)/staff/     # Staff pages
    (auth)/login/      # Login
    mobile/admin/      # Mobile admin pages (reuse shared clients)
    api/               # Distribution, signed URLs, report CSV export
  components/
    admin/             # Client components for admin actions/views
    staff/             # Client components for staff workflows
  lib/
    constants.ts       # Shared enums/labels
    time.ts            # IST helpers
    transitions.ts     # Lead/document/application state machines
    permissions.ts     # Pure role/ownership checks (tested)
    distribution.ts    # Pure balanced-distribution planner (tested)
    utils.ts           # INR/phone formatting
  server/
    auth/              # Session, guards, password hashing, actions
    services/          # Business logic / server actions
    storage/           # Supabase storage client
    db.ts              # Prisma singleton
  middleware.ts        # Route-level auth + role protection
tests/                 # Vitest unit tests
```

---

## Getting started

### Prerequisites
- Node.js 18.18+
- A PostgreSQL database (local or Supabase)
- Optional: a Supabase project + storage bucket for document uploads

### 1. Install
```bash
npm install
```

### 2. Configure environment
Copy `.env.example` to `.env` and fill in the values:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
JWT_SECRET=replace-with-a-long-random-secret-at-least-32-chars

# Supabase Postgres (use the pooled URL for DATABASE_URL and direct for DIRECT_URL)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/loan_crm?schema=public"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/loan_crm?schema=public"

# Supabase Storage (server-only)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=replace-me
SUPABASE_STORAGE_BUCKET=loan-documents
```

> `JWT_SECRET` must be at least 16 chars (32+ recommended). Never expose the
> Supabase **service role** key to the client.

### 3. Create the schema
```bash
npx prisma db push        # or: npx prisma migrate dev
```

### 4. Seed demo data
```bash
npm run prisma:seed
```
The seed is idempotent for users/banks/targets and only bulk-creates leads when the
`Lead` table is empty.

### 5. Run
```bash
npm run dev
```

Open:
- Login: <http://localhost:3000/login>
- Desktop admin: `/admin/dashboard`
- Staff: `/staff/dashboard`
- Mobile admin: `/mobile/admin`

### Demo credentials
| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@demo.com` | `Admin@123` |
| Staff | `staff1@demo.com` … `staff20@demo.com` | `Staff@123` |

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Generate Prisma client + production build |
| `npm run start` | Run the production build |
| `npm run lint` | ESLint |
| `npm test` | Run Vitest unit tests |
| `npm run prisma:generate` | Regenerate Prisma client |
| `npm run prisma:push` | Push schema to the database |
| `npm run prisma:migrate` | Create/apply a dev migration |
| `npm run prisma:seed` | Seed demo data |

---

## Roles & permissions

- **ADMIN** – full access to the admin portal and mobile admin, all leads,
  documents, applications, employees, banks, targets and reports.
- **STAFF** – access to the staff portal only; can read/act on leads currently
  assigned to them and applications they own.
- `middleware.ts` blocks unauthenticated requests and redirects users away from
  the wrong area (admin ↔ staff).
- Server-side guards (`requireAuth`, `requireRole`) re-check the session on every
  action, and `sessionVersion` invalidates sessions when an account is
  deactivated or a password is reset.
- Pure ownership rules live in `src/lib/permissions.ts` so they are unit-tested.

---

## Business rules

- **Lead lifecycle**: `NEW → ASSIGNED → CONTACTED → INTERESTED / NOT_INTERESTED /
  FOLLOW_UP → CONVERTED / CLOSED` (enforced by `lib/transitions.ts`).
- **Distribution**: unassigned `NEW` leads are spread to the least-loaded active
  staff (`lib/distribution.ts`), keeping workload difference ≤ 1.
- **Documents**: only `UPLOADED` documents can be verified/rejected; rejection
  requires a reason and allows re-upload.
- **Applications**: submission to a bank requires all scheme-required documents to
  be `VERIFIED`; status changes are validated against the state machine and fully
  audited. Disbursal/closure marks the lead `CONVERTED`.
- **Targets & reports** are computed in **Asia/Kolkata (IST)**.
- **Auditing**: sensitive mutations write to `AuditLog`.

---

## Reports & CSV export

`/admin/reports` and `/mobile/admin/reports` accept `?from=YYYY-MM-DD&to=YYYY-MM-DD`
and expose CSV downloads via:

```
GET /api/reports/export?type=leads|calls|applications|followups|staff&from=&to=
```

The route is admin-only and streams `text/csv` with a download filename.

---

## Testing

```bash
npm test
```

Covers:
- `tests/transitions.test.ts` – lead/document/application state machines.
- `tests/permissions.test.ts` – role and ownership rules.
- `tests/distribution.test.ts` – balanced, deterministic lead distribution.

---

## Deployment (Vercel + Supabase)

1. **Create a Supabase project**, copy the pooled connection string into
   `DATABASE_URL` and the direct connection string into `DIRECT_URL`.
2. **Create a storage bucket** (private) and add its name to
   `SUPABASE_STORAGE_BUCKET`; add the project URL and service role key.
3. Run `npx prisma db push` (or commit migrations and run
   `npx prisma migrate deploy`) against Supabase, then seed if desired.
4. **Import the repo into Vercel** and set the same environment variables in
   Project Settings → Environment Variables. `JWT_SECRET` must be a strong random
   value.
5. Deploy. Build command: `npm run build` (already runs `prisma generate`).
6. After deploy, sign in with an admin account and verify:
   - `/admin/dashboard`, `/admin/reports`
   - `/mobile/admin`
   - a document upload + signed URL open
   - a CSV export download

> The Supabase service role key is only used server-side. Never prefix it with
> `NEXT_PUBLIC_`.

---

## Troubleshooting

- **`P1001: Can't reach database server`** – Postgres isn't running or the URL is
  wrong. Start Postgres/Supabase and re-run `npx prisma db push`.
- **Windows `EPERM`/file-lock during `prisma generate`** – stop running `next dev`
  / node processes and retry `npm run build`.
- **Document upload fails** – confirm `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
  and that the bucket exists. Files must be PDF/JPG/PNG and ≤ 4 MB.
- **Logged out unexpectedly** – deactivation or a password reset increments
  `sessionVersion`, intentionally invalidating existing sessions.

---

## Status

Implemented end-to-end: foundation/auth, leads & distribution, staff calling &
follow-ups, documents & verification, banks/schemes, applications & status
history, admin dashboard & reports/CSV, targets, customers, admin follow-ups, and
desktop + mobile admin parity. Unit tests and this guide are included.

Possible next steps: e-mail/SMS notifications, per-bank document variants, audit
log viewer, and scheduled report delivery.
