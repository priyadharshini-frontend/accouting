# Accounting rules

- Store all currency amounts as integer halalas; currency is SAR in this MVP.
- Tax is calculated from basis points (Saudi standard rate default 1500).
- A posted journal must have positive equal debit and credit totals.
- Invoice posting: Dr 1100 Accounts Receivable; Cr 4000 Sales Revenue; Cr 2100 VAT Payable.
- Bill posting design: Dr expense/inventory; Dr VAT Receivable; Cr Accounts Payable. Purchase posting/payment workflows are not yet exposed in the HTTP API.
- Customer receipt design: Dr Bank; Cr Accounts Receivable. Supplier payment design: Dr Accounts Payable; Cr Bank. Allocation workflows are not yet exposed.
- Posted journals are immutable; reversal creates a new journal with debit/credit sides swapped.
- Closed accounting periods reject new postings.
- Reports must be derived from journal lines. Do not treat cached dashboard figures as authoritative.
- Document counters are scoped by organization and incremented inside the same MongoDB transaction as invoice posting.
