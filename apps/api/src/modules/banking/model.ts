import { Schema, model, models } from "mongoose";
const bankSchema = new Schema({ organizationId: { type: Schema.Types.ObjectId, required: true }, name: { type: String, required: true, trim: true }, accountNumber: { type: String, trim: true }, openingBalance: { type: Number, default: 0, min: 0 } }, { timestamps: true }); bankSchema.index({ organizationId: 1, name: 1 });
export const BankAccount = models.BankAccount ?? model("BankAccount", bankSchema);
const txSchema = new Schema({ organizationId: { type: Schema.Types.ObjectId, required: true }, bankAccountId: { type: Schema.Types.ObjectId, required: true }, date: { type: Date, required: true }, description: { type: String, required: true }, amount: { type: Number, required: true }, reference: String, number: String }, { timestamps: true }); txSchema.index({ organizationId: 1, bankAccountId: 1, date: -1 });
export const BankTransaction = models.BankTransaction ?? model("BankTransaction", txSchema);
