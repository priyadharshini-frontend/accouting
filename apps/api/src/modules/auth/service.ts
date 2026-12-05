import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { randomBytes, createHmac } from "node:crypto";
import mongoose from "mongoose";
import { env } from "../../config/env";
import { User } from "./model";
import { Organization } from "../organizations/model";
import { accountingService } from "../accounting/service";
import { AuthError, ConflictError } from "../../common/errors/AppError";
const hashToken = (token: string) => createHmac("sha256", env.JWT_REFRESH_SECRET).update(token).digest("hex");
const publicUser = (user: any, org: any) => ({ id: String(user._id), name: user.name, email: user.email, role: user.role, organizationId: String(org._id), organizationName: org.name });
export class AuthService {
  private access(user: any, org: any) { return jwt.sign({ organizationId: String(org._id), role: user.role, email: user.email }, env.JWT_ACCESS_SECRET, { subject: String(user._id), expiresIn: `${env.ACCESS_TOKEN_MINUTES}m`, issuer: "ledgerline-api", audience: "ledgerline-web" }); }
  private async issue(user: any, org: any) { if (typeof user.$session === "function") user.$session(null); const refreshToken = randomBytes(48).toString("base64url"); user.refreshHash = hashToken(refreshToken); await user.save(); return { accessToken: this.access(user, org), refreshToken, user: publicUser(user, org) }; }
  async register(input: { organizationName: string; name: string; email: string; password: string }) {
    const session = await mongoose.startSession(); let result: any;
    try { await session.withTransaction(async () => {
      const organization = await Organization.create([{ name: input.organizationName.trim(), currency: "SAR", vatRateBps: 1500 }], { session });
      const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
      const users = await User.create([{ organizationId: organization[0]._id, name: input.name.trim(), email: input.email.toLowerCase().trim(), passwordHash, role: "Owner" }], { session });
      await accountingService.seedAccounts(String(organization[0]._id), session);
      result = { user: users[0], organization: organization[0] };
    }); } catch (error: any) { if (error?.code === 11000) throw new ConflictError("Email already registered"); throw error; } finally { await session.endSession(); }
    return this.issue(result.user, result.organization);
  }
  async login(email: string, password: string) {
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+passwordHash +refreshHash");
    if (!user || (user.lockedUntil && user.lockedUntil.getTime() > Date.now())) throw new AuthError("Invalid credentials or account temporarily locked");
    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) { user.failedLogins += 1; if (user.failedLogins >= 8) user.lockedUntil = new Date(Date.now() + 15 * 60_000); await user.save(); throw new AuthError("Invalid credentials"); }
    user.failedLogins = 0; user.lockedUntil = undefined;
    const org = await Organization.findById(user.organizationId); if (!org) throw new AuthError();
    return this.issue(user, org);
  }
  async refresh(token?: string) {
    if (!token) throw new AuthError("Refresh token missing");
    const oldHash = hashToken(token); const user = await User.findOne({ refreshHash: oldHash }).select("+refreshHash");
    if (!user) throw new AuthError("Refresh token invalid or already used");
    const org = await Organization.findById(user.organizationId); if (!org) throw new AuthError();
    const refreshToken = randomBytes(48).toString("base64url");
    const changed = await User.updateOne({ _id: user._id, refreshHash: oldHash }, { $set: { refreshHash: hashToken(refreshToken) } });
    if (changed.modifiedCount !== 1) throw new AuthError("Refresh token invalid or already used");
    return { accessToken: this.access(user, org), refreshToken, user: publicUser(user, org) };
  }
  async logout(token?: string) { if (token) await User.updateOne({ refreshHash: hashToken(token) }, { $unset: { refreshHash: 1 } }); }
  async changePassword(userId: string, current: string, next: string) {
    const user = await User.findById(userId).select("+passwordHash +refreshHash");
    if (!user || !await argon2.verify(user.passwordHash, current)) throw new AuthError("Current password is incorrect");
    user.passwordHash = await argon2.hash(next, { type: argon2.argon2id }); user.refreshHash = undefined; user.failedLogins = 0; user.lockedUntil = undefined; await user.save();
  }
}
export const authService = new AuthService();
