# Upgrade notes for the expanded workspace

## New and connected workflows
- Purchase bill routes are mounted at `/api/purchases`.
- Customer receipts are available at `POST /api/sales/receipts` and `GET /api/sales/receipts`. The first implementation allocates the full receipt amount to one or more posted invoices through the API; the current UI supports one invoice per receipt.
- Banking account and manual transaction routes are mounted at `/api/banking`. Manual transactions create balanced journals against the Cash and Bank control account (1000). This is not bank statement import or reconciliation.
- Manual journals and reversals are exposed at `/api/accounting/journals`.
- Accounting periods are available at `/api/periods`; closing a period blocks subsequent journal posting through the accounting service.
- Owner/Admin audit history is exposed at `/api/audit`. Invoice, receipt, bill, journal, bank, period and master-data mutations attempt audit writes; current audit writes are best-effort after the business mutation and are not transactionally atomic. This is a release blocker for financial production use.
- Dashboard values now come from invoices, bills and ledger reports rather than hard-coded demo values.
- Purchases, banking, accounting, reports, contacts and items have working initial UI screens.
- Docker images now build a Node API runtime and static Nginx frontend rather than running the Vite development server in the web container.

## Existing database migration
The authentication user collection now enforces globally unique email addresses because login is email-based and does not ask the user to select an organization. Before deployment:
1. Stop writes and take a verified database backup.
2. Check for duplicate email values across all organizations.
3. Resolve duplicates manually with the account owners.
4. Start MongoDB only with `docker compose up -d mongo`, wait for it to become healthy, then run `docker compose exec mongo mongosh ledgerline /scripts/migrate-email-index.js`. The scripts directory is mounted read-only into the MongoDB container.
5. Deploy the updated API.

Do not run index migrations against production without a backup and a tested restore path.

## Important accounting constraints
- Customer receipt workflow supports posted invoices only and requires the receipt amount to be fully allocated. The UI currently allocates to one invoice at a time.
- The bank account model is not yet mapped to individual general-ledger cash accounts; manual bank transaction journals use account 1000. Do not treat the bank account list as a reconciled bank subledger.
- Opening balances entered on a bank account are not automatically journalized.
- VAT is rounded per invoice line to the nearest halala. Confirm this rounding policy against your approved accounting/tax policy.
- The reports are ledger summaries and have not been independently reconciled or certified.

## Schema changes in this revision (fresh databases only)
- Unique indexes on `number`, `idempotencyKey` (invoices, bills, receipts) and `reversalOf` (journal entries) are now **partial** indexes instead of `sparse`. Compound sparse indexes still index documents that lack the optional field (because `organizationId` is always present), which caused duplicate-key errors on the second record per organization.
- `JournalLine` now stores the entry `date`; reports filter on it directly instead of loading every entry id first.
- No migration script is provided. If a database was created by an earlier revision, it contains the old indexes and lines without `date`: for development data, delete it (`docker compose down -v` destroys the local volumes) and start again. Do not point this revision at real financial data without writing and testing a migration.
