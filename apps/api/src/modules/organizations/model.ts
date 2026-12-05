import { Schema, model, models } from "mongoose";
const schema = new Schema({ name: { type: String, required: true, trim: true, maxlength: 160 }, vatNumber: { type: String, trim: true, maxlength: 30 }, currency: { type: String, default: "SAR", enum: ["SAR"] }, vatRateBps: { type: Number, default: 1500, min: 0, max: 10000 }, address: { type: String, maxlength: 500 }, phone: { type: String, maxlength: 40 } }, { timestamps: true });
export const Organization = models.Organization ?? model("Organization", schema);
