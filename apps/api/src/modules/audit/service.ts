import { AuditLog } from "./model";
import { logger } from "../../config/logger";
export const auditService = {
 append: (event: Record<string, unknown>) => AuditLog.create(event),
 appendBestEffort: async (event: Record<string, unknown>) => { try { return await AuditLog.create(event); } catch (error) { logger.error({ error, action: event.action, entity: event.entity }, "Audit event could not be persisted"); return null; } },
 recent: (organizationId: string) => AuditLog.find({ organizationId }).sort({ createdAt: -1 }).limit(100).lean()
};
