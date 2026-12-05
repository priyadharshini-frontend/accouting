import { Schema, model, models } from "mongoose";
const schema = new Schema({ organizationId: { type: Schema.Types.ObjectId, required: true, index: true }, name: { type: String, required: true, trim: true, maxlength: 160 }, type: { type: String, enum: ["customer", "vendor", "both"], required: true }, email: { type: String, lowercase: true, trim: true }, vatNumber: { type: String, trim: true, maxlength: 30 }, phone: { type: String, trim: true, maxlength: 40 }, address: { type: String, trim: true, maxlength: 500 } }, { timestamps: true });
schema.index({ organizationId: 1, name: 1 });
schema.index({ organizationId: 1, email: 1 }, { sparse: true });
export const Contact = models.Contact ?? model("Contact", schema);
