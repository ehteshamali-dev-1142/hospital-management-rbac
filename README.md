# ClinicalOps HMS

A hospital operations workbench that shows **server-enforced role-based access control**, **guarded workflow state machines** and an **audit trail of every permission decision**.

Next.js 15 · Hono · TypeScript · Zod · Turso (libSQL)

> **Demo project with synthetic data only.** Sign-in is a persona switcher, not real authentication. Never enter real patient information.

## Try it in two minutes

Requires Node.js 22 or newer.

```bash
npm install
npm run build:shared   # the API and web app import the compiled package
npm run dev:api        # terminal 1, http://localhost:4000
npm run dev:web        # terminal 2, http://localhost:3000
```

No configuration is needed: the API creates and seeds a local database on first start.

Things to try:

1. Switch from **Dr. Arjun Patel** to **Elena Vance** (system admin). *Billing & claims* and *Audit trail* appear; switch back and they are gone.
2. As **Hannah Brooks** (pharmacist), dispense the Azithromycin order with a note.
3. As **Dr. Arjun Patel**, move the triaged encounter straight to *Completed*. The API answers 409 and lists what is allowed.
4. Call the API as a role that lacks the permission, then open *Audit trail* as **Elena Vance** and filter by *Denied*. *Developer / API trace* at the bottom of the page shows the raw request and status codes:

   ```bash
   curl -i -H "x-demo-user-id: u-doc" http://localhost:4000/api/audit   # 403
   ```

## Repository layout

```text
apps/
  api/                 Hono REST API
    src/routes/        One file per resource
    src/middleware/    Authentication, RBAC, audit
    src/policy.ts      Permission decisions
    src/db/            libSQL client, schema, queries, seed data
    tests/             Runs in-process against a temporary database
  web/                 Next.js App Router workbench
    src/components/    Panels and controls
    src/hooks/         Data loading and actions
packages/
  shared-types/        Domain models, request schemas, permissions,
                       state machines and the error shape
docs/
  ARCHITECTURE.md      Request flow and trade-offs
  STATUS.md            What is done and what is left
```

## Roles and permissions

The table lives in [`permissions.ts`](packages/shared-types/src/permissions.ts). The API enforces it, and the web app reads the same copy to decide which tabs, panels and buttons to show.

| Persona | Role | Patients | Encounters | Orders | Claims | Audit |
|---|---|---|---|---|---|---|
| Maya Lin | Front desk | read, register | read, create | | | |
| Jordan Reyes | Triage nurse | read | read, update | read | | |
| Dr. Arjun Patel | Physician | read | read, create, update | read | | |
| Hannah Brooks | Pharmacist | read | read | read, dispense Rx | | |
| Omar Hassan | Lab technician | read | read | read, fulfill lab and imaging | | |
| Claire Bennett | Billing | read | read | read | read, update | |
| David Kim | Department admin | read | read | read | read | read |
| Elena Vance | System admin | read | read | read | read | read |

Some permissions are declared for planned features and have no endpoint yet (triage records, order creation, claim creation). See [STATUS.md](docs/STATUS.md).

## State machines

Defined once in [`state-machines.ts`](packages/shared-types/src/state-machines.ts). Any move not shown returns `409`, including staying in the same state.

```text
Encounter   CHECKED_IN ──> TRIAGED ──> IN_PROGRESS ──> COMPLETED
                │                          ▲
                └──────────────────────────┘
            any open state ──> CANCELLED

Order       PENDING ──> IN_PROGRESS ──> COMPLETED
                │                           ▲
                └───────────────────────────┘
            any open state ──> CANCELLED

Claim       DRAFT ──> SUBMITTED ──> PAID
              ▲            └──────> DENIED
              └──────────────────────┘
```

## API

All `/api` routes except the persona list require the `x-demo-user-id` header.

| Method | Path | Permission |
|---|---|---|
| GET | `/health` | public |
| GET | `/api/auth/personas` | public |
| GET | `/api/me` | any persona |
| GET, POST | `/api/patients` | `patient:read`, `patient:create` |
| GET, POST | `/api/encounters` | `encounter:read`, `encounter:create` |
| PATCH | `/api/encounters/:id/status` | `encounter:update` |
| GET | `/api/orders` | `order:read` |
| PATCH | `/api/orders/:id/fulfill` | `order:lab:fulfill` |
| PATCH | `/api/orders/:id/dispense` | `order:rx:dispense` |
| GET | `/api/claims` | `billing:read` |
| PATCH | `/api/claims/:id/status` | `billing:update_status` |
| GET | `/api/audit` | `audit:read` |

Errors always have the same shape:

```json
{ "error": { "code": "INVALID_TRANSITION", "message": "Cannot move from TRIAGED to COMPLETED. Allowed next: IN_PROGRESS, CANCELLED.", "from": "TRIAGED", "to": "COMPLETED", "allowed": ["IN_PROGRESS", "CANCELLED"] } }
```

| Status | Code |
|---|---|
| 400 | `VALIDATION_FAILED` |
| 401 | `UNAUTHORIZED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 409 | `INVALID_TRANSITION`, `CONFLICT` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 500 | `INTERNAL` |

## Scripts

| Command | What it does |
|---|---|
| `npm test` | Builds shared types, then runs the API tests. No server or database setup needed |
| `npm run typecheck` | Type-checks all workspaces, tests included |
| `npm run lint` | ESLint |
| `npm run build` | Builds shared types, API and web |
| `npm run check` | All of the above, as CI runs it |

## Configuration

Copy [`.env.example`](.env.example) to `.env` to use [Turso](https://turso.tech) or change ports and origins. In production the API refuses to start without `TURSO_DATABASE_URL`.

## Deploy to Vercel

[`vercel.json`](vercel.json) deploys both apps as one project with two [services](https://vercel.com/docs/services) on one domain: `/api/*` and `/health` go to the API, everything else to the web app.

1. Create a Turso database and token.
2. Import the repository into Vercel. Leave the root directory at the repository root.
3. Add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` as environment variables. Do not set `NEXT_PUBLIC_API_URL`.
4. Deploy. The first API request creates the tables and seeds the demo data.

The services have no bindings: only the browser calls the API, never the web server.

Anyone who has the link can act as any persona, and there is no rate limiting. Use synthetic data only.

## Demo shortcuts

| Here | A real system would |
|---|---|
| Trusts `x-demo-user-id` as identity | Verify a session or signed token |
| Publishes the persona list | Keep the user directory private |
| Writes audit rows after the request, to an ordinary table | Write them in the same transaction, to append-only storage |
| No rate limiting | Limit requests per client |
| Creates tables at startup, or on the first request | Run versioned migrations |

More in [ARCHITECTURE.md](docs/ARCHITECTURE.md).
