import rateLimit from "express-rate-limit";
const standard = { windowMs: 15 * 60 * 1000, standardHeaders: true as const, legacyHeaders: false as const };
export const loginLimiter = rateLimit({ ...standard, limit: 8, message: { success: false, error: { code: "RATE_LIMITED", message: "Too many login attempts. Try again later." } } });
export const registerLimiter = rateLimit({ ...standard, limit: 5, message: { success: false, error: { code: "RATE_LIMITED", message: "Too many registration attempts. Try again later." } } });
