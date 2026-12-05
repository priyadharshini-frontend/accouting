import { Router, Request, Response } from "express";
import { z } from "zod";
import { authenticate } from "../../common/middleware/auth";
import { allowRoles } from "../../common/middleware/rbac";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { validate } from "../../common/middleware/validate";
import { accountingService } from "./service";
import { Account } from "./models";
import { journalSchema } from "@ledgerline/shared";
import { auditService } from "../audit/service";
export const accountingRoutes = Router(); accountingRoutes.use(authenticate);
accountingRoutes.get("/accounts", asyncHandler(async (req:Request,res:Response)=>res.json({success:true,data:await Account.find({organizationId:req.user!.organizationId}).sort({code:1}).lean()})));
accountingRoutes.post("/seed", allowRoles("Owner","Admin"), asyncHandler(async(req,res)=>{await accountingService.seedAccounts(req.user!.organizationId);res.json({success:true,data:{seeded:true}});}));
accountingRoutes.get("/journals",asyncHandler(async(req,res)=>res.json({success:true,data:await accountingService.journals(req.user!.organizationId)})));
accountingRoutes.post("/journals",allowRoles("Owner","Admin","Accountant"),validate(z.object({body:journalSchema,params:z.object({}).passthrough(),query:z.object({}).passthrough()})),asyncHandler(async(req,res)=>{const data=await accountingService.post({organizationId:req.user!.organizationId,date:new Date(req.body.date),memo:req.body.memo,lines:req.body.lines});await auditService.appendBestEffort({organizationId:req.user!.organizationId,userId:req.user!.id,action:"journal.posted",entity:"JournalEntry",entityId:data._id,after:{memo:data.memo}});res.status(201).json({success:true,data});}));
accountingRoutes.post(
  "/journals/:id/reverse",
  allowRoles("Owner", "Admin", "Accountant"),
  asyncHandler(async (req, res) => {
    const id = req.params.id;

    if (typeof id !== "string" || !id) {
      res.status(400).json({
        success: false,
        message: "Invalid journal id"
      });
      return;
    }

    const data = await accountingService.reverse(
      req.user!.organizationId,
      id,
      new Date()
    );

    await auditService.appendBestEffort({
      organizationId: req.user!.organizationId,
      userId: req.user!.id,
      action: "journal.reversed",
      entity: "JournalEntry",
      entityId: data._id,
      after: { reversalOf: id }
    });

    res.status(201).json({ success: true, data });
  })
);