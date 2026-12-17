# ClinicalOps HMS — Multi-Department RBAC & State-Machine Workbench

A full-stack Hospital Management System (HMS) monorepo built with **Next.js (App Router)**, **Hono**, and **TypeScript + Zod** shared contracts. Designed to demonstrate server-enforced Role-Based Access Control (RBAC), clinical workflow state transitions, immutable audit logging, and multi-cloud / edge deployment readiness.

> **Disclaimer:** All clinical personas, patients, encounters, lab/pharmacy orders, and insurance claims in this repository use synthetic demo data for architectural and security demonstration purposes.

---

## Monorepo Architecture

```text
hospital-management-rbac/
├── apps/
│   ├── api/                  # Hono REST API (:4000), RBAC middleware, state guards & tests
│   └── web/                  # Next.js 15 App Router workbench (:3000) & persona switcher
├── packages/
│   └── shared-types/         # Shared Zod schemas, TypeScript domain types & role/action contracts
└── package.json              # npm workspaces root configuration & scripts
```

## Database

The API stores data in [Turso](https://turso.tech) (libSQL). Copy `.env.example` to `.env` and set
`TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Tables are created and demo data is seeded on first start.
With both left empty, development uses a local file at `apps/api/data/local.db`.

> `npm run test:api` calls the running API and writes to whichever database it uses. Do not point it at real data.
