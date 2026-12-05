import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../common/middleware/auth";
import { allowRoles } from "../../common/middleware/rbac";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { validate } from "../../common/middleware/validate";
import { BankAccount, BankTransaction } from "./model";
import { accountingService } from "../accounting/service";
import mongoose from "mongoose";
import { NotFoundError } from "../../common/errors/AppError";
import { auditService } from "../audit/service";
export const bankingRoutes = Router(); bankingRoutes.use(authenticate);
const accountBody = z.object({ name: z.string().trim().min(1).max(120), accountNumber: z.string().max(80).optional(), openingBalance: z.number().int().nonnegative().safe().default(0) });
const transactionBody = z.object({ bankAccountId: z.string().min(1), date: z.string().date(), description: z.string().trim().min(1).max(240), direction: z.enum(["inflow", "outflow"]), amount: z.number().int().positive().safe(), accountCode: z.string().min(1).max(32), reference: z.string().max(100).optional() }).refine(v=>v.accountCode!=="1000",{path:["accountCode"],message:"Choose a counter-account other than Cash and Bank"});
bankingRoutes.get("/accounts", asyncHandler(async (req,res)=>res.json({success:true,data:await BankAccount.find({organizationId:req.user!.organizationId}).lean()})));
bankingRoutes.post("/accounts",allowRoles("Owner","Admin","Accountant"),validate(z.object({body:accountBody,params:z.object({}).passthrough(),query:z.object({}).passthrough()})),asyncHandler(async(req,res)=>{const data=await BankAccount.create({organizationId:req.user!.organizationId,...req.body});await auditService.appendBestEffort({organizationId:req.user!.organizationId,userId:req.user!.id,action:"bank-account.created",entity:"BankAccount",entityId:data._id,after:{name:data.name}});res.status(201).json({success:true,data});}));
bankingRoutes.get("/transactions",asyncHandler(async(req,res)=>res.json({success:true,data:await BankTransaction.find({organizationId:req.user!.organizationId}).sort({date:-1}).limit(200).lean()})));
bankingRoutes.post("/transactions",allowRoles("Owner","Admin","Accountant"),validate(z.object({body:transactionBody,params:z.object({}).passthrough(),query:z.object({}).passthrough()})),asyncHandler(async(req,res)=>{
 const org=req.user!.organizationId; const session=await mongoose.startSession(); let result:any;
 try { await session.withTransaction(async()=>{ const bank=await BankAccount.findOne({_id:req.body.bankAccountId,organizationId:org}).session(session); if(!bank)throw new NotFoundError("Bank account not found");
 const counter=await accountingService.nextNumber(org,"bank-transaction","BT",session); const lines=req.body.direction==="inflow"?[{accountCode:"1000",debit:req.body.amount,credit:0},{accountCode:req.body.accountCode,debit:0,credit:req.body.amount}]:[{accountCode:req.body.accountCode,debit:req.body.amount,credit:0},{accountCode:"1000",debit:0,credit:req.body.amount}];
 await accountingService.post({organizationId:org,date:new Date(req.body.date),memo:req.body.description,sourceType:"bank-transaction",lines},session); const docs=await BankTransaction.create([{organizationId:org,bankAccountId:bank._id,date:new Date(req.body.date),description:req.body.description,amount:req.body.direction==="inflow"?req.body.amount:-req.body.amount,reference:req.body.reference,number:counter}],{session});result=docs[0]; }); } finally { await session.endSession(); }
 await auditService.appendBestEffort({organizationId:org,userId:req.user!.id,action:"bank-transaction.posted",entity:"BankTransaction",entityId:result._id,after:{amount:result.amount,description:result.description}});res.status(201).json({success:true,data:result}); }));
