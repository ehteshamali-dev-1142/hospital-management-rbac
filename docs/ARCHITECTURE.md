# Architecture

## Request flow

```text
 Next.js workbench (apps/web)
   persona switcher ──> x-demo-user-id header
          │
          ▼  HTTP + JSON
 Hono API (apps/api)
   CORS ──> body limit
          │
          ▼
   authenticate          who is calling?                      401
          │
          ▼
   requirePermission     may this role do this?               403 ──┐
          │                                                         │
          ▼                                                         │
   route handler         valid body? record exists?     400 / 404   │
          │                                                         │
          ▼                                                         │
   state machine         is this move legal?                  409   │
          │                                                         │
          ▼                                                         ▼
   conditional UPDATE    still in the state we checked?  409   audit log
          │                                              (every RBAC decision)
          ▼
   libSQL: local file in development, Turso in production

 packages/shared-types: models · request schemas · permissions · transitions · errors
 (imported by both sides)
```

## How the pieces fit

**Authentication and authorization are separate.** `authenticate` turns a request into a user. `requirePermission` asks `policy.ts` whether that user may act. Replacing demo sign-in with real tokens changes only the first.

**The server is the only enforcement point.** The workbench reads the same permission table (`apps/web/src/lib/access.ts`) to hide tabs, panels and buttons a role cannot use, and does not request data it would be refused. That is convenience, not security: a direct call still gets a 403 and a `DENY` audit entry.

**Some rules depend on the record.** A lab technician cannot fulfill a prescription. `requirePermission` can load the order type before deciding.

**State changes are checked twice.** The handler validates the move, then the update includes `WHERE status = <what was validated>`. Of two simultaneous dispenses, one gets 200 and the other 409.

**The audit log records decisions, not outcomes.** `allowed` is what the policy said; `statusCode` is how the request ended. An allowed request that hits an illegal transition shows as allowed with 409.

## Trade-offs

- **libSQL with hand-written SQL.** Small schema, parameterised queries, no ORM to learn. The same code runs against a local file and Turso.
- **Migrations on demand.** `CREATE TABLE IF NOT EXISTS` plus added columns, run once per process: at startup locally, on the first request of a serverless instance. Versioned migrations would be needed for anything larger.
- **Audit writes can be lost.** The row is written after the change. If that write fails, the error is logged and the client still gets the true result. A transactional outbox would close the gap.
- **Unauthenticated requests are not audited**, because no permission is checked and there is no actor to record.
- **No department scoping.** Department admins see all departments.
- **No pagination.** Lists return everything; the audit log returns the newest 100.
