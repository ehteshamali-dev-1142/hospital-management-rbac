# ClinicalOps HMS: project status

Last audited: 2026-12-17

## How to use this file

- `[x]` done, `[ ]` left. Tick a task when its "Done when" line is true.
- Priority: **P0** before the repo or site is shared, **P1** core workflow gap, **P2** polish.
- Task IDs (for example `ORD-1`) can go in commit messages.
- Update the summary table and "Last audited" date when tasks change.

## Summary

| Module | Status | Next task |
|---|---|---|
| 1. Patient registry & triage | Partially done | REG-1 Start Encounter |
| 2. Encounter & care flow board | Partially done | ENC-1 Group by stage |
| 3. Orders, lab & pharmacy | Partially done | ORD-1 Create orders |
| 4. Billing & claims | Partially done, close | BIL-1 Action buttons |
| 5. Audit & compliance console | Partially done, close | AUD-3 Log failed logins |
| 6. Request & policy drawer | Partially done, close | INS-1 Headers and body |
| 7. Security & API hardening | Partially done | SEC-3b Rate limiting |
| 8. Vercel deployment | Partially done | DEP-3 Turso database |
| 9. Repo quality & docs | Partially done | REPO-1 Commit and push |

## Recommended order

1. REPO-1, REPO-2
2. SEC-3b, SEC-4
3. DEP-3, DEP-5
4. REPO-3b
5. ORD-1, REG-1
6. Remaining P1, then P2

---

## 1. Patient registry & triage

Files: `apps/web/src/components/PatientRegistry.tsx`, `PatientLine.tsx`, `apps/api/src/routes/patients.ts`, `packages/shared-types/src/models.ts`

### Done
- [x] Patient list with MRN and date of birth; search by name, MRN or phone
- [x] Registration form with labels and required-field check
- [x] Allergy badges
- [x] `GET /api/patients`, `POST /api/patients`

### Left
- [ ] **REG-1 (P1)** Start Encounter button on a patient. Uses the existing `POST /api/encounters`; needs `createEncounter` in `api-client.ts`.
  Done when: front desk or physician can start a visit with department and chief complaint, and it appears on the board.
- [ ] **REG-2 (P1)** Chief complaint as its own field (today it is free-text `notes` on the encounter).
  Done when: schema, database column, API and UI all carry `chiefComplaint`.
- [ ] **REG-3 (P1)** Triage record: `POST /api/triage`, a table, and a form for acuity and vitals. `TriageRecordSchema` exists but is unused.
  Done when: a triage nurse can record triage and the encounter moves to `TRIAGED`.
- [ ] **REG-4 (P2)** Triage queue sorted by acuity, then waiting time. Depends on REG-3.
- [ ] **REG-5 (P2)** Show age next to date of birth.
- [ ] **REG-6 (P2)** Show allergies only to permitted roles, enforced in the API response. Decide which roles first.
- [ ] **REG-7 (P2)** Validation messages beside each field instead of only in the banner.

## 2. Encounter & care flow board

Files: `apps/web/src/components/EncounterBoard.tsx`, `packages/shared-types/src/state-machines.ts`, `apps/api/src/routes/encounters.ts`

Current states: `CHECKED_IN -> TRIAGED -> IN_PROGRESS -> COMPLETED`, or `CANCELLED`.

### Done
- [x] Stage track per encounter
- [x] Status selector that marks disallowed moves
- [x] `PATCH /api/encounters/:id/status` with 409 on illegal or concurrent changes

### Left
- [ ] **ENC-1 (P1)** Group encounters by stage (columns or sections).
- [x] **ENC-2 (P1)** Explain blocked moves: current state and allowed next states.
- [ ] **ENC-3 (P2)** One button per allowed next state in place of the dropdown.
- [ ] **ENC-4 (decision)** `IN_CONSULTATION`, `OBSERVATION` and `DISCHARGED` are not in the code. Suggested: label `IN_PROGRESS` as "In consultation", and add the other two only if needed (shared types, state machine, tests).

## 3. Orders, lab & pharmacy

Files: `apps/web/src/components/OrderBoard.tsx`, `apps/api/src/routes/orders.ts`, `apps/api/src/policy.ts`

### Done
- [x] Order list with patient identity and status
- [x] Note input, Dispense Rx and Complete Lab / Imaging
- [x] `GET /api/orders`, `PATCH /api/orders/:id/fulfill`, `PATCH /api/orders/:id/dispense`
- [x] 403 for wrong role; 409 for re-dispensing a closed order (with test)

### Left
- [ ] **ORD-1 (P1)** `POST /api/orders` and a form for physicians (type, details, encounter).
  Done when: a physician can create Lab and Rx orders, other roles get 403, and tests cover both.
- [x] **ORD-2 (P2)** Hide tabs, panels and action buttons a role cannot use.
- [ ] **ORD-3 (P2)** Filter by type and status.

## 4. Billing & claims

Files: `apps/web/src/components/ClaimsPanel.tsx`, `apps/api/src/routes/claims.ts`

Current states: `DRAFT -> SUBMITTED -> PAID | DENIED`, `DENIED -> DRAFT`. There is no `APPROVE`.

### Done
- [x] Amount, payer, status, patient and encounter reference
- [x] State changes limited to billing roles, 409 on illegal moves
- [x] Billing tab hidden from roles without `billing:read`

### Left
- [ ] **BIL-1 (P1)** Buttons for allowed actions (Submit, Mark paid, Mark denied, Reopen).
- [ ] **BIL-2 (P2)** Enforce `billing:submit` for submission, or remove the unused permission.
- [ ] **BIL-3 (P2)** Create-claim endpoint and form (`billing:create` is unused).
- [x] **BIL-4 (P2)** Reject a change to the current status. Applies to encounters too.

## 5. Audit & compliance console

Files: `apps/web/src/components/AuditTrail.tsx`, `apps/api/src/middleware/audit.ts`

### Done
- [x] All / Allowed / Denied filter, plain-language entries
- [x] Role, endpoint, reason and timestamp
- [x] `GET /api/audit` restricted to admin roles

### Left
- [x] **AUD-1 (P1)** Show actor name and department.
- [x] **AUD-2 (P1)** Separate policy denials from other failures.
- [ ] **AUD-3 (P2)** Log failed authentication (401).
- [ ] **AUD-4 (P2)** Pagination beyond the latest 100 entries.
- [ ] **AUD-5 (P2)** Scope department admins to their own department.

## 6. Request & policy drawer

File: `apps/web/src/components/ApiTrace.tsx`

### Done
- [x] Closed by default behind a "Developer / API trace" link
- [x] Status, action, actor, time and response JSON; adds technical detail to audit entries

### Left
- [ ] **INS-1 (P2)** Show request headers and request body.
- [ ] **INS-2 (P2)** Keep a short history of recent requests.

## 7. Security & API hardening

This is a portfolio demo with synthetic data. It must not hold real patient data.

- [x] **SEC-1 (P0)** Validate input: trimmed names, real date of birth, length limits.
- [x] **SEC-2 (P0)** Return 400 for malformed JSON.
- [x] **SEC-3a (P0)** CORS limited to configured origins; 32 KB body limit.
- [ ] **SEC-3b (P0)** Rate limiting.
- [ ] **SEC-4 (P0)** Visible "demo, synthetic data only" notice, since identity is just the `x-demo-user-id` header.
- [ ] **SEC-5 (P1)** Resolve `npm audit` findings (2 high, 2 moderate on 2026-12-17). Some need major upgrades.
- [ ] **SEC-6 (P2)** Real authentication. Required before any real use.

## 8. Vercel deployment

One Vercel project with two services, `web` and `api`, defined in `vercel.json`.

- [x] **DEP-1 (P0)** Vercel entry (`apps/api/src/app.ts`), with migrations on the first request.
- [x] **DEP-2 (P0)** Build `packages/shared-types` before each app.
- [ ] **DEP-3 (P0)** Create the Turso database and test against it. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
- [x] **DEP-4 (P0)** Web calls the API on its own origin; leave `NEXT_PUBLIC_API_URL` unset on Vercel.
- [ ] **DEP-5 (P0)** Check every workflow on the live site.

## 9. Repo quality & docs

- [ ] **REPO-1 (P0)** Commit and push the redesign, fixes and cleanup. Keep `Claude outputs/` out of the commit.
- [ ] **REPO-2 (P0)** Commit `package-lock.json` (no longer ignored). CI needs it.
- [x] **REPO-3a (P0)** README: overview, personas, setup, architecture.
- [ ] **REPO-3b (P0)** README: live link and screenshots.
- [x] **REPO-4 (P0)** Remove README claims of "immutable" audit logs and edge readiness.
- [x] **REPO-5 (P1)** Fill or delete the empty `rbac.test.ts` and `workflows.test.ts`.
- [x] **REPO-6 (P1)** CI: build and test on each push.
- [ ] **REPO-7 (P2)** Replace "St. Jude" (a real hospital's name) with an invented one.

## Verification notes

- 2026-12-17: lint, typecheck, build and 31 of 31 API tests passed.
- Tests run in-process against a temporary database.
- `vercel build` passed and the built API ran locally behind the same rewrites.
- Not yet tested: a real Turso database, a live Vercel deployment.
