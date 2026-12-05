import { app } from "./app";
import { connectDatabase } from "./config/db";
import { redis } from "./config/redis";
import { env } from "./config/env";
import { logger } from "./config/logger";
import mongoose from "mongoose";
async function start() {
 await connectDatabase();
 try { await redis.connect(); } catch (error) { logger.warn({ error }, "Redis unavailable; API continues without cache"); }
 const server = app.listen(env.PORT, () => logger.info({ port: env.PORT }, "Ledgerline API listening"));
 let closing = false;
 const shutdown = () => {
  if (closing) return; closing = true;
  server.close(() => {
   void Promise.allSettled([redis.quit(), mongoose.disconnect()]).then(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 15_000).unref();
 };
 process.on("SIGTERM", shutdown); process.on("SIGINT", shutdown);
 process.on("unhandledRejection", reason => logger.error({ reason }, "Unhandled rejection"));
 process.on("uncaughtException", error => { logger.fatal({ error }, "Uncaught exception"); shutdown(); });
}
void start().catch(error => { logger.fatal({ error }, "Startup failed"); process.exit(1); });
