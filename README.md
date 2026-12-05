# Ledgerline — Saudi SME accounting foundation

React 18 + Vite + TypeScript frontend; Express + TypeScript API; MongoDB 7 replica set; Redis. Functional scope includes organization registration/authentication, customers/suppliers, items/services, sales invoices, customer receipts and allocations, purchase bills, chart of accounts, journals, periods, manual bank transactions, audit log, and financial summaries. Currency is SAR and the default VAT rate is 15% (configurable in organization data).

## Run it yourself

You need **Node.js 20+** and **Docker Desktop** (for MongoDB/Redis, or for everything). Windows PowerShell, macOS and Linux all work; the commands below are identical.

### Option A: everything in Docker (one command)
```bash
node scripts/setup.mjs        # creates .env with random JWT secrets (no Node? see the note below)
docker compose up --build
```
Open **http://localhost:5173** and choose **Create an organization**. API: http://localhost:4000, readiness: http://localhost:4000/health/ready.
Stop with `Ctrl+C`, then `docker compose down` (keeps your data; `down -v` deletes it).

*No Node installed?* Copy `.env.example` to `.env` and paste two different 64-character hex strings into `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`. PowerShell: `[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))`, run twice.

### Option B: develop with hot reload (API + web on your machine, database in Docker)
```bash
npm install
npm run setup          # creates .env with random JWT secrets
npm run db:up          # starts MongoDB (replica set) + Redis in Docker; wait ~20 s until `docker compose ps` shows "healthy"
npm run dev            # API on :4000, web on :5173
```
Open **http://localhost:5173** and choose **Create an organization**. Optional demo data: `npm run seed` (login `demo@ledgerline.sa` / `Ledgerline!2026`).

### Check that it works
With the API running: `npm run smoke` runs 48 end-to-end checks (accounting, reports, tenant isolation, auth). It registers throwaway organizations and the API allows 5 registrations per 15 minutes per IP, so run it once per 15 minutes or restart the API between runs.
Other commands: `npm run typecheck` · `npm test` · `npm run build`.

### Troubleshooting
- **`Startup failed ... ReplicaSetNoPrimary` / ECONNREFUSED**: MongoDB is not up yet. MongoDB must run as a replica set because the API uses transactions. `docker compose ps` should show `mongo` as healthy.
- **Environment validation error on start**: run `npm run setup`.
- **`429 Too many ... attempts`**: the in-memory rate limiter (8 logins / 5 registrations per 15 min per IP). Restart the API to reset it.
- **PowerShell shows `NativeCommandError` while building**: PowerShell labels Docker's normal progress output (written to stderr) as an error. Check whether the build actually failed with `echo $LASTEXITCODE`; if it did, read the last lines of the output (for example `docker compose build --progress plain api 2>&1 | Select-Object -Last 40`).
- **Port already in use**: something else is on 4000, 5173, 27017 or 6379.

## Production readiness status

**This repository is not yet certified or approved for production financial processing.** The current delivery is a strengthened development/staging foundation. Before real customer data or live accounting use, complete and verify all items in `docs/production-readiness.md`. In particular, implement and test supplier payment allocations, bank reconciliation/import, credit notes/refunds, invoice PDF/numbering policy, inventory costing, organization membership/invitations, MFA and recovery, session/device management, tenant-isolation penetration tests, automated backups and restore drills, monitoring/alerting, rate limiting across distributed instances, CI/CD, load tests, and independent security/accounting review.

## Accounting and tax boundaries

ZATCA Phase 2 e-invoicing, invoice signing, QR/XML generation, clearance/reporting integration and filing are explicitly out of scope for this build. VAT summaries are management/accounting summaries only, not a tax return or ZATCA filing. Confirm chart-of-account mappings, VAT treatment, tax invoice requirements, and accounting policy with a Saudi-qualified accountant/tax adviser before use.

## Commands
`npm install` · `npm run typecheck` · `npm test` · `npm run build`

For an existing database, back it up first and review `docs/upgrade-notes.md`; the authentication model now requires globally unique user email addresses. The migration helper is `scripts/migrate-email-index.js` and must be run with `mongosh` after resolving any duplicate emails.

## Data conventions
Monetary values in API/database are integer halalas. Never use floating-point values for persisted monetary amounts. Every tenant-owned query must include `organizationId`. Financial postings must use MongoDB transactions and balanced journal lines. Draft documents can be voided; posted entries must be reversed rather than edited or deleted.
