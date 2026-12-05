// End-to-end smoke test. Usage: node scripts/smoke.mjs [baseUrl]
// Requires a running API + MongoDB replica set. Creates throwaway organizations.
// Note: each run makes 4 registration calls and the API allows 5 per 15 minutes per IP,
// so run it once per 15 minutes (or restart the API between runs).
const BASE = process.argv[2] ?? process.env.API_URL ?? "http://localhost:4000";
let passed = 0;
let failed = 0;
const check = (name, ok, extra = "") => {
  if (ok) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name} ${extra}`); }
};

class Client {
  constructor() { this.token = null; this.cookie = null; }
  async call(method, path, body, { auth = true, cookie = true } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (auth && this.token) headers.Authorization = `Bearer ${this.token}`;
    if (cookie && this.cookie) headers.Cookie = this.cookie;
    const res = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get("set-cookie");
    if (set && set.includes("ll_refresh=")) this.cookie = set.split(";")[0];
    let json = null;
    try { json = await res.json(); } catch { /* empty */ }
    return { status: res.status, body: json };
  }
}

const stamp = Date.now();
const password = "Sup3r-Secret-Pass!";

async function register(label) {
  const c = new Client();
  const r = await c.call("POST", "/api/auth/register", {
    organizationName: `Smoke ${label} ${stamp}`,
    name: `Tester ${label}`,
    email: `smoke-${label}-${stamp}@example.com`.toLowerCase(),
    password,
  });
  if (r.status === 429) throw new Error("Registration is rate limited (5 per 15 minutes per IP). Restart the API or wait 15 minutes, then run the smoke test again.");
  if (r.status !== 201) throw new Error(`register failed: ${r.status} ${JSON.stringify(r.body)}`);
  c.token = r.body.data.accessToken;
  c.email = `smoke-${label}-${stamp}@example.com`.toLowerCase();
  return c;
}

console.log(`Smoke testing ${BASE}`);
const ready = await fetch(`${BASE}/health/ready`).then((r) => r.status).catch(() => 0);
check("health/ready returns 200", ready === 200, `got ${ready}`);

console.log("\nAuth");
const a = await register("a");
const b = await register("b");
check("registered two organizations", !!a.token && !!b.token);
const dup = await new Client().call("POST", "/api/auth/register", { organizationName: "Dup Co", name: "Dup", email: a.email, password });
check("duplicate email rejected (409)", dup.status === 409, `got ${dup.status}`);
const weak = await new Client().call("POST", "/api/auth/register", { organizationName: "Weak Co", name: "Weak", email: `weak-${stamp}@example.com`, password: "short" });
check("weak password rejected (400)", weak.status === 400, `got ${weak.status}`);
const noAuth = await new Client().call("GET", "/api/sales/invoices");
check("unauthenticated request rejected (401)", noAuth.status === 401, `got ${noAuth.status}`);
const badLogin = await new Client().call("POST", "/api/auth/login", { email: a.email, password: "wrong-password-123" });
check("wrong password rejected (401)", badLogin.status === 401, `got ${badLogin.status}`);

const oldCookie = a.cookie;
const refreshed = await a.call("POST", "/api/auth/refresh");
check("refresh issues new access token", refreshed.status === 200 && !!refreshed.body?.data?.accessToken, `got ${refreshed.status}`);
a.token = refreshed.body.data.accessToken;
const replay = await new Client().call("POST", "/api/auth/refresh", null, { cookie: false }).then(async () => {
  const c = new Client(); c.cookie = oldCookie; return c.call("POST", "/api/auth/refresh");
});
check("rotated refresh token cannot be replayed (401)", replay.status === 401, `got ${replay.status}`);

console.log("\nMaster data");
const cust = await a.call("POST", "/api/contacts", { name: "Acme Trading", type: "customer", email: "ap@acme.example" });
const vend = await a.call("POST", "/api/contacts", { name: "Desert Supplies", type: "vendor" });
check("create customer", cust.status === 201, JSON.stringify(cust.body));
check("create vendor", vend.status === 201, JSON.stringify(vend.body));
const item = await a.call("POST", "/api/items", { name: "Consulting hour", type: "service", unitPrice: 50000, taxRateBps: 1500 });
check("create item", item.status === 201, JSON.stringify(item.body));
const customerId = cust.body.data._id;
const vendorId = vend.body.data._id;

console.log("\nSales invoice -> receipt");
const invBody = { contactId: customerId, issueDate: "2026-03-10", dueDate: "2026-04-10", idempotencyKey: `inv-${stamp}-1`, lines: [{ description: "Consulting", quantity: 2, unitPrice: 50000, taxRateBps: 1500 }] };
const inv = await a.call("POST", "/api/sales/invoices", invBody);
check("create draft invoice", inv.status === 201 && inv.body.data.total === 115000, JSON.stringify(inv.body));
const inv2 = await a.call("POST", "/api/sales/invoices", invBody);
check("idempotency key returns same invoice", inv2.status === 201 && inv2.body.data._id === inv.body.data._id);
const posted = await a.call("POST", `/api/sales/invoices/${inv.body.data._id}/post`);
check("post invoice (transaction)", posted.status === 200 && posted.body.data.number === "INV-0001", JSON.stringify(posted.body));
const repost = await a.call("POST", `/api/sales/invoices/${inv.body.data._id}/post`);
check("cannot post an invoice twice (409)", repost.status === 409, `got ${repost.status}`);
const voidPosted = await a.call("POST", `/api/sales/invoices/${inv.body.data._id}/void`);
check("cannot void a posted invoice (409)", voidPosted.status === 409, `got ${voidPosted.status}`);
const over = await a.call("POST", "/api/sales/receipts", { contactId: customerId, date: "2026-03-15", amount: 200000, allocations: [{ invoiceId: inv.body.data._id, amount: 200000 }] });
check("over-allocated receipt rejected (409)", over.status === 409, `got ${over.status}`);
const rct = await a.call("POST", "/api/sales/receipts", { contactId: customerId, date: "2026-03-15", amount: 50000, idempotencyKey: `rct-${stamp}-1`, allocations: [{ invoiceId: inv.body.data._id, amount: 50000 }] });
check("partial receipt accepted", rct.status === 201 && rct.body.data.number === "RCT-0001", JSON.stringify(rct.body));
const invList = await a.call("GET", "/api/sales/invoices");
check("invoice paidAmount updated", invList.body.data.find((i) => i._id === inv.body.data._id)?.paidAmount === 50000);

console.log("\nPurchase bill");
const bill = await a.call("POST", "/api/purchases/bills", { contactId: vendorId, issueDate: "2026-03-12", dueDate: "2026-04-12", lines: [{ description: "Office supplies", quantity: 1, unitPrice: 20000, taxRateBps: 1500 }] });
check("create draft bill", bill.status === 201 && bill.body.data.total === 23000, JSON.stringify(bill.body));
const billPosted = await a.call("POST", `/api/purchases/bills/${bill.body.data._id}/post`);
check("post bill", billPosted.status === 200 && billPosted.body.data.number === "BILL-0001", JSON.stringify(billPosted.body));

console.log("\nBanking");
const bank = await a.call("POST", "/api/banking/accounts", { name: "Main account", openingBalance: 0 });
check("create bank account", bank.status === 201, JSON.stringify(bank.body));
const btx = await a.call("POST", "/api/banking/transactions", { bankAccountId: bank.body.data._id, date: "2026-03-16", description: "Bank fee", direction: "outflow", amount: 500, accountCode: "5000" });
check("post bank transaction", btx.status === 201, JSON.stringify(btx.body));

console.log("\nReports (ledger must reflect the postings above)");
const tb = await a.call("GET", "/api/reports/trial-balance");
const rows = tb.body?.data ?? [];
check("trial balance has rows", tb.status === 200 && rows.length > 0, `status ${tb.status}, ${rows.length} rows`);
const sumD = rows.reduce((s, r) => s + r.debit, 0);
const sumC = rows.reduce((s, r) => s + r.credit, 0);
check("trial balance debits equal credits", rows.length > 0 && sumD === sumC, `${sumD} vs ${sumC}`);
const byCode = Object.fromEntries(rows.map((r) => [r.code, r]));
check("AR 1100 balance = 65000", byCode["1100"]?.balance === 65000, JSON.stringify(byCode["1100"]));
check("Cash 1000 balance = 49500", byCode["1000"]?.balance === 49500, JSON.stringify(byCode["1000"]));
const pl = await a.call("GET", "/api/reports/profit-loss");
const income = (pl.body?.data ?? []).filter((r) => r.type === "income").reduce((s, r) => s + r.amount, 0);
const expense = (pl.body?.data ?? []).filter((r) => r.type === "expense").reduce((s, r) => s + r.amount, 0);
check("P&L income = 100000, expense = 20500", income === 100000 && expense === 20500, `income ${income} expense ${expense}`);
const bs = await a.call("GET", "/api/reports/balance-sheet");
const assets = (bs.body?.data ?? []).filter((r) => r.type === "asset").reduce((s, r) => s + r.amount, 0);
const liabEq = (bs.body?.data ?? []).filter((r) => r.type !== "asset").reduce((s, r) => s + r.amount, 0);
check("balance sheet balances (assets = liabilities + equity)", assets > 0 && assets === liabEq, `assets ${assets} vs L+E ${liabEq}`);
const vat = await a.call("GET", "/api/reports/vat");
check("VAT: payable 15000, receivable 3000", vat.body?.data?.vatPayable === 15000 && vat.body?.data?.vatReceivable === 3000, JSON.stringify(vat.body?.data));
const badDate = await a.call("GET", "/api/reports/trial-balance?start=2026-13-45");
check("invalid report date rejected (400)", badDate.status === 400, `got ${badDate.status}`);

console.log("\nJournals, reversal, periods");
const unbalanced = await a.call("POST", "/api/accounting/journals", { date: "2026-03-20", memo: "bad", lines: [{ accountCode: "1000", debit: 100, credit: 0 }, { accountCode: "4000", debit: 0, credit: 90 }] });
check("unbalanced journal rejected (422)", unbalanced.status === 422, `got ${unbalanced.status}`);
const unknown = await a.call("POST", "/api/accounting/journals", { date: "2026-03-20", memo: "bad", lines: [{ accountCode: "9999", debit: 100, credit: 0 }, { accountCode: "4000", debit: 0, credit: 100 }] });
check("unknown account rejected (422)", unknown.status === 422, `got ${unknown.status}`);
const jr = await a.call("POST", "/api/accounting/journals", { date: "2026-03-20", memo: "Owner contribution", lines: [{ accountCode: "1000", debit: 100000, credit: 0 }, { accountCode: "3000", debit: 0, credit: 100000 }] });
check("post balanced journal", jr.status === 201, JSON.stringify(jr.body));
const rev = await a.call("POST", `/api/accounting/journals/${jr.body.data._id}/reverse`);
check("reverse journal", rev.status === 201, JSON.stringify(rev.body));
const rev2 = await a.call("POST", `/api/accounting/journals/${jr.body.data._id}/reverse`);
check("double reversal rejected (409)", rev2.status === 409, `got ${rev2.status}`);
const per = await a.call("POST", "/api/periods", { name: "Q1 2025", start: "2025-01-01", end: "2025-03-31" });
check("create period", per.status === 201, JSON.stringify(per.body));
const overlap = await a.call("POST", "/api/periods", { name: "Overlap", start: "2025-03-01", end: "2025-04-30" });
check("overlapping period rejected (409)", overlap.status === 409, `got ${overlap.status}`);
const closed = await a.call("POST", `/api/periods/${per.body.data._id}/close`);
check("close period", closed.status === 200 && closed.body.data.closed === true, JSON.stringify(closed.body));
const inClosed = await a.call("POST", "/api/accounting/journals", { date: "2025-02-01", memo: "late", lines: [{ accountCode: "1000", debit: 100, credit: 0 }, { accountCode: "3000", debit: 0, credit: 100 }] });
check("posting into closed period rejected (409)", inClosed.status === 409, `got ${inClosed.status}`);

console.log("\nTenant isolation (org B must not see or touch org A)");
const bInv = await b.call("GET", "/api/sales/invoices");
check("org B sees none of org A's invoices", bInv.status === 200 && bInv.body.data.length === 0);
const bTb = await b.call("GET", "/api/reports/trial-balance");
check("org B trial balance is empty", bTb.status === 200 && bTb.body.data.length === 0);
const bPost = await b.call("POST", `/api/sales/invoices/${inv.body.data._id}/post`);
check("org B cannot post org A's invoice (404/409)", [404, 409].includes(bPost.status), `got ${bPost.status}`);
const bInvCust = await b.call("POST", "/api/sales/invoices", { ...invBody, idempotencyKey: undefined });
check("org B cannot invoice org A's customer (404)", bInvCust.status === 404, `got ${bInvCust.status}`);
const bAudit = await b.call("GET", "/api/audit");
check("org B audit log excludes org A events", bAudit.status === 200 && bAudit.body.data.every((e) => e.action !== "invoice.posted"));
const aAudit = await a.call("GET", "/api/audit");
check("org A audit log records postings", aAudit.status === 200 && aAudit.body.data.some((e) => e.action === "invoice.posted"));

console.log("\nLogout");
const out = await a.call("POST", "/api/auth/logout");
check("logout succeeds", out.status === 200);
const afterOut = await a.call("POST", "/api/auth/refresh");
check("refresh after logout rejected (401)", afterOut.status === 401, `got ${afterOut.status}`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
