import mongoose from "mongoose";
import { Contact } from "../contacts/model";
import { Invoice, PaymentReceived } from "./model";
import { accountingService } from "../accounting/service";
import { AccountingError, ConflictError, NotFoundError } from "../../common/errors/AppError";
import { auditService } from "../audit/service";
export class ReceiptService {
  async list(org: string) { return PaymentReceived.find({ organizationId: org }).sort({ date: -1 }).limit(100).lean(); }
  async receive(org: string, userId: string, input: { contactId: string; date: string; amount: number; allocations: { invoiceId: string; amount: number }[]; reference?: string; idempotencyKey?: string }) {
    if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw new AccountingError("Receipt amount must be a positive integer in halalas");
    if (input.idempotencyKey) { const existing = await PaymentReceived.findOne({ organizationId: org, idempotencyKey: input.idempotencyKey }); if (existing) return existing; }
    const allocated = input.allocations.reduce((sum, a) => sum + a.amount, 0);
    if (allocated !== input.amount || input.allocations.some(a => !Number.isSafeInteger(a.amount) || a.amount <= 0)) throw new AccountingError("Receipt allocations must equal the receipt amount");
    const session = await mongoose.startSession(); let result: any;
    try { await session.withTransaction(async () => {
      const customer = await Contact.findOne({ _id: input.contactId, organizationId: org, type: { $in: ["customer", "both"] } }).session(session);
      if (!customer) throw new NotFoundError("Customer not found");
      const invoiceIds = input.allocations.map(a => a.invoiceId);
      if (new Set(invoiceIds).size !== invoiceIds.length) throw new AccountingError("An invoice may only appear once in a receipt");
      for (const allocation of input.allocations) {
        const invoice = await Invoice.findOne({ _id: allocation.invoiceId, organizationId: org, contactId: input.contactId, status: "posted" }).session(session);
        if (!invoice) throw new NotFoundError("Posted invoice not found for this customer");
        const outstanding = invoice.total - (invoice.paidAmount ?? 0);
        if (allocation.amount > outstanding) throw new ConflictError("Receipt allocation exceeds invoice outstanding balance");
        invoice.paidAmount = (invoice.paidAmount ?? 0) + allocation.amount; await invoice.save({ session });
      }
      const number = await accountingService.nextNumber(org, "receipt", "RCT", session);
      const docs = await PaymentReceived.create([{ organizationId: org, number, contactId: input.contactId, amount: input.amount, date: new Date(input.date), reference: input.reference, idempotencyKey: input.idempotencyKey, allocations: input.allocations.map(a => ({ invoiceId: a.invoiceId, amount: a.amount })) }], { session });
      await accountingService.post({ organizationId: org, date: new Date(input.date), memo: `Customer receipt ${number}`, sourceType: "receipt", sourceId: String(docs[0]._id), lines: [{ accountCode: "1000", debit: input.amount, credit: 0 }, { accountCode: "1100", debit: 0, credit: input.amount }] }, session);
      result = docs[0];
    }); } catch (error: any) { if (input.idempotencyKey && error?.code === 11000) { const existing = await PaymentReceived.findOne({ organizationId: org, idempotencyKey: input.idempotencyKey }); if (existing) return existing; } throw error; } finally { await session.endSession(); }
    await auditService.appendBestEffort({ organizationId: org, userId, action: "receipt.created", entity: "PaymentReceived", entityId: result._id, after: { number: result.number, amount: result.amount } });
    return result;
  }
}
export const receiptService = new ReceiptService();
