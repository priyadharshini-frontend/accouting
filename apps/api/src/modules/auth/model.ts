import { Schema, model, models } from "mongoose";
const schema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["Owner", "Admin", "Accountant", "Viewer"], default: "Owner" },
  refreshHash: { type: String, select: false },
  failedLogins: { type: Number, default: 0 },
  lockedUntil: Date
}, { timestamps: true });
schema.index({ email: 1 }, { unique: true });
schema.index({ organizationId: 1, role: 1 });
export const User = models.User ?? model("User", schema);
