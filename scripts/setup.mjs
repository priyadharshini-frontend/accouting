// Creates .env from .env.example with freshly generated secrets. Safe to re-run:
// an existing .env is never overwritten unless it still has empty/placeholder secrets.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env");
const examplePath = path.join(root, ".env.example");
const secret = () => randomBytes(32).toString("hex");
const weak = (v) => !v || v.length < 32 || /replace|change-this|dev-only|example/i.test(v);

let text = existsSync(envPath) ? readFileSync(envPath, "utf8") : readFileSync(examplePath, "utf8");
const created = !existsSync(envPath);
let touched = created;
for (const key of ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"]) {
  const re = new RegExp(`^${key}=(.*)$`, "m");
  const match = text.match(re);
  if (!match) { text += `\n${key}=${secret()}\n`; touched = true; }
  else if (weak(match[1].trim())) { text = text.replace(re, `${key}=${secret()}`); touched = true; }
}
if (touched) writeFileSync(envPath, text);
console.log(created ? "Created .env with new random JWT secrets." : touched ? "Updated .env: replaced missing/weak JWT secrets." : ".env already looks good; nothing changed.");
