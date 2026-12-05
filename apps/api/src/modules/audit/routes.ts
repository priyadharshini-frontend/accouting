import { Router } from "express";
import { authenticate } from "../../common/middleware/auth";
import { allowRoles } from "../../common/middleware/rbac";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { auditService } from "./service";
export const auditRoutes=Router(); auditRoutes.use(authenticate,allowRoles("Owner","Admin"));
auditRoutes.get("/",asyncHandler(async(req,res)=>res.json({success:true,data:await auditService.recent(req.user!.organizationId)})));
