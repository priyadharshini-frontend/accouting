import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";
// Load the repo-root .env regardless of the working directory (npm workspaces run
// scripts from apps/api). Real environment variables (Docker, CI, hosting) always win.
dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });
dotenv.config();
const schema = z.object({
 NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
 PORT: z.coerce.number().int().positive().default(4000),
 WEB_ORIGIN: z.string().url().default("http://localhost:5173"),
 MONGODB_URI: z.string().min(1), REDIS_URL: z.string().default("redis://localhost:6379"),
 JWT_ACCESS_SECRET: z.string().min(32), JWT_REFRESH_SECRET: z.string().min(32),
 ACCESS_TOKEN_MINUTES: z.coerce.number().int().min(5).max(60).default(15),
 REFRESH_TOKEN_DAYS: z.coerce.number().int().min(1).max(90).default(30),
 COOKIE_SECURE: z.enum(["true", "false"]).default("false")
}).superRefine((value, ctx) => {
 if (value.NODE_ENV === "production") {
  if (value.COOKIE_SECURE !== "true") ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["COOKIE_SECURE"], message: "COOKIE_SECURE must be true in production" });
  if (!value.WEB_ORIGIN.startsWith("https://")) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["WEB_ORIGIN"], message: "WEB_ORIGIN must use HTTPS in production" });
  if (/replace|change-this|dev-only|example/i.test(value.JWT_ACCESS_SECRET + value.JWT_REFRESH_SECRET)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["JWT_ACCESS_SECRET"], message: "Replace development JWT secrets before production" });
 }
});
export const env = schema.parse(process.env);
