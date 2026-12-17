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
├── data/
│   └── turbodb/
│       └── hms-store.json    # Local JSON-backed persistence store with seeded clinical records
└── package.json              # npm workspaces root configuration & scripts