# API reference (initial workflow set)

Base URL: `/api`. Successful responses use `{ success: true, data }`; errors use `{ success: false, error: { code, message, details?, requestId } }`. Protected endpoints require `Authorization: Bearer <accessToken>`. The refresh credential is an httpOnly cookie scoped to `/api/auth`.

## Authentication
- `POST /auth/register` — creates an organization, owner, and default chart of accounts. Password minimum 12 characters.
- `POST /auth/login` — returns access token and sets rotated refresh cookie.
- `POST /auth/refresh` — atomically rotates refresh cookie; replayed tokens are rejected.
- `POST /auth/logout` — revokes the current refresh credential.
- `POST /auth/change-password` — authenticated; currentPassword and newPassword (minimum 12 characters).

## Master data
- `GET/POST /contacts` — tenant-scoped customers, vendors, and both.
- `GET/POST /items` — tenant-scoped products and services.

## Sales
- `GET/POST /sales/invoices` — create draft invoice with integer-halalas line prices and VAT basis points.
- `POST /sales/invoices/:id/post` — posts balanced AR/revenue/VAT journal.
- `POST /sales/invoices/:id/void` — draft-only void. Posted invoices must be reversed through accounting policy; they cannot be voided.
- `GET/POST /sales/receipts` — customer receipts. Receipt amount must be fully allocated to posted invoices; API accepts multiple allocations, current UI handles one invoice per receipt. Use an idempotencyKey for safe retries.

## Purchases
- `GET/POST /purchases/bills` — list/create supplier bill drafts.
- `POST /purchases/bills/:id/post` — posts expense/VAT payable journal.
- `POST /purchases/bills/:id/void` — draft-only void. Supplier payment allocation is not yet implemented.

## Banking
- `GET/POST /banking/accounts` — create/list bank account records. Opening balances are stored but not automatically journalized.
- `GET /banking/transactions` — recent manual transactions.
- `POST /banking/transactions` — manually records and journals a transaction. It uses GL account 1000 as the cash/bank control account; no statement import or reconciliation is provided.

## Accounting and periods
- `GET /accounting/accounts` — chart of accounts.
- `GET/POST /accounting/journals` — list/post balanced manual journals.
- `POST /accounting/journals/:id/reverse` — posts a reversal; original entries are retained.
- `GET/POST /periods` — list/create accounting periods.
- `POST /periods/:id/close` — closes a period; posting dates inside closed periods are rejected.
- `GET /audit` — Owner/Admin audit event history.

## Reports
- `GET /reports/trial-balance?start=YYYY-MM-DD&end=YYYY-MM-DD`
- `GET /reports/profit-loss?start=YYYY-MM-DD&end=YYYY-MM-DD`
- `GET /reports/balance-sheet?asOf=YYYY-MM-DD`
- `GET /reports/vat?start=YYYY-MM-DD&end=YYYY-MM-DD`

VAT figures are internal ledger summaries, not a tax filing or ZATCA submission. The endpoint `/api/docs` returns a compact route inventory.
