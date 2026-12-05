# Production readiness checklist

## Release blockers — must pass before live financial use
- [ ] Complete tenant model: organization membership, invitations, role assignment, user deactivation, owner transfer, and per-organization access tests.
- [ ] Security: MFA, password reset/recovery, CSRF review for cookie endpoints, device/session management, access-token revocation, distributed rate limiting, secret manager, dependency/SAST scanning, penetration test.
- [ ] Audit integrity: write audit events in the same MongoDB transaction as each financial mutation, enforce append-only permissions, retention policy and tamper-evident export. Current audit writes are best-effort after commit and are not transactionally atomic.
- [ ] Accounting: approved chart of accounts, account mapping setup, locked-period enforcement for every posting path, immutable posted entries, reversal workflow, idempotency under concurrency, rounding policy and multi-line tax calculation tests.
- [ ] Sales: customer receipts with partial/multiple allocations, overpayment/unapplied cash, credit notes, refunds, discounts, shipping, invoice numbering, PDF/print, aging and statements.
- [ ] Purchases: supplier payments, partial allocations, supplier credits, expense capture, due-date aging.
- [ ] Banking: statement import, duplicate detection, matching, reconciliation, transfer workflow and reconciliation lock.
- [ ] Inventory: stock movements, valuation/costing method, COGS journals, negative-stock policy, adjustments and returns.
- [ ] Reports: trial balance, P&L, balance sheet, cash flow, AR/AP aging, VAT report; reconcile to independently prepared expected ledgers.
- [ ] Reliability: replica-set failover tests, automated encrypted backups, restore drills, migration/index strategy, graceful shutdown, job retry/dead-letter policy.
- [ ] Operations: CI build/typecheck/tests, staging environment, error monitoring, structured logs, metrics, alerting, uptime checks, incident response and rollback plan.
- [ ] Compliance: privacy notice, retention/deletion policy, access logging, Saudi tax/accounting review. ZATCA Phase 2 integration is not included in this release.

## Known limitations in this delivery
The frontend remains a partial workflow UI; several backend capabilities are API-first. Supplier payments, credit notes, bank statement reconciliation, inventory accounting, cash-flow reporting, MFA, password recovery, multi-user organization membership and production observability are not complete. The initial customer receipt workflow supports allocation only to posted invoices and requires full allocation of the received amount.

## Verification record
Verified in a Linux sandbox with Node 22, MongoDB 7.0 as a single-node replica set, and Redis 7:
- `npm ci`, `npm run typecheck`, `npm test` (9 unit tests) and `npm run build` pass.
- `npm run smoke` (scripts/smoke.mjs, 48 checks) passes against the API run natively with only the root `.env`, and against the API built the way `apps/api/Dockerfile` builds it (`npm ci`, build, `npm prune --omit=dev`, `node dist/server.js`). It covers registration/login/refresh rotation, invoices, receipts, bills, bank transactions, journals/reversals, period locking, trial balance / P&L / balance sheet / VAT figures, and tenant isolation between two organizations.
- A real-browser (Firefox headless) run of the UI: sign-up, add customer, create and post an invoice, reports, session restore on reload, logout/login, RTL toggle.

**Not verified:** the Docker images and `docker compose up` were not run (no Docker engine in the sandbox); behaviour on MongoDB Atlas; load, failover, backup/restore, security testing; Safari/Chrome.
**Not covered by tests:** the unit tests in `apps/api/tests` are thin; the smoke script is the only real integration coverage. Lint is a placeholder (`eslint.config.js` only lists ignores).

Defects found and fixed during verification: unique+sparse compound indexes that rejected every second journal entry / draft invoice / bill / receipt per organization; report queries that matched `organizationId` as a string (all reports were empty); balance-sheet "current earnings" that added expenses instead of subtracting them; the API not finding the root `.env` when started via npm workspaces; no sign-up screen.
