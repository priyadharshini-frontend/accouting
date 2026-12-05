import { Schema, model, models } from "mongoose";
const schema = new Schema({ organizationId: { type: Schema.Types.ObjectId, required: true, index: true }, name: { type: String, required: true, trim: true, maxlength: 160 }, type: { type: String, enum: ["product", "service"], required: true }, unitPrice: { type: Number, required: true, min: 0 }, taxRateBps: { type: Number, default: 1500, min: 0, max: 10000 } }, { timestamps: true });
schema.index({ organizationId: 1, name: 1 });
export const Item = models.Item ?? model("Item", schema);
