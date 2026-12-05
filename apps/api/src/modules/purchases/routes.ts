import {Router,Request,Response} from "express";
import {z} from "zod";
import {billSchema} from "@ledgerline/shared";
import {authenticate} from "../../common/middleware/auth";
import {allowRoles} from "../../common/middleware/rbac";
import {asyncHandler} from "../../common/utils/asyncHandler";
import {validate} from "../../common/middleware/validate";
import {purchaseService} from "./service";
import {NotFoundError} from "../../common/errors/AppError";
import {auditService} from "../audit/service";

export const purchaseRoutes=Router();
purchaseRoutes.use(authenticate);
purchaseRoutes.get("/bills",asyncHandler(async(req:Request,res:Response)=>res.json({success:true,data:await purchaseService.list(req.user!.organizationId)})));
purchaseRoutes.post("/bills",allowRoles("Owner","Admin","Accountant"),validate(z.object({body:billSchema,params:z.object({}).passthrough(),query:z.object({}).passthrough()})),asyncHandler(async(req:Request,res:Response)=>{const data=await purchaseService.createDraft(req.user!.organizationId,req.body);await auditService.appendBestEffort({organizationId:req.user!.organizationId,userId:req.user!.id,action:"bill.created",entity:"Bill",entityId:data._id,after:{status:data.status,total:data.total}});res.status(201).json({success:true,data});}));
purchaseRoutes.post("/bills/:id/post",allowRoles("Owner","Admin","Accountant"),asyncHandler(async(req:Request,res:Response)=>{const id=req.params.id;if(typeof id!=="string")throw new NotFoundError("Bill not found");const data=await purchaseService.post(req.user!.organizationId,id);await auditService.appendBestEffort({organizationId:req.user!.organizationId,userId:req.user!.id,action:"bill.posted",entity:"Bill",entityId:data?._id,after:{number:data?.number,total:data?.total}});res.json({success:true,data});}));
purchaseRoutes.post("/bills/:id/void",allowRoles("Owner","Admin","Accountant"),asyncHandler(async(req:Request,res:Response)=>{const id=req.params.id;if(typeof id!=="string")throw new NotFoundError("Bill not found");const data=await purchaseService.void(req.user!.organizationId,id);await auditService.appendBestEffort({organizationId:req.user!.organizationId,userId:req.user!.id,action:"bill.voided",entity:"Bill",entityId:data._id,after:{status:data.status}});res.json({success:true,data});}));
