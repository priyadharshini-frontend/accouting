import { Request, Response } from "express";
import { reportsService } from "./service";
import { ValidationError } from "../../common/errors/AppError";
const parseDate = (value: unknown, endOfDay = false) => {
 if (value === undefined) return undefined;
 if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new ValidationError("Dates must use YYYY-MM-DD format");
 const parsed = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
 if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0,10) !== value) throw new ValidationError("Date is invalid");
 return parsed;
};
export const reportsController = {
 trialBalance: async (req:Request,res:Response) => res.json({success:true,data:await reportsService.trialBalance(req.user!.organizationId,parseDate(req.query.start),parseDate(req.query.end,true))}),
 profitLoss: async (req:Request,res:Response) => res.json({success:true,data:await reportsService.profitLoss(req.user!.organizationId,parseDate(req.query.start),parseDate(req.query.end,true))}),
 balanceSheet: async (req:Request,res:Response) => res.json({success:true,data:await reportsService.balanceSheet(req.user!.organizationId,parseDate(req.query.asOf,true))}),
 vat: async (req:Request,res:Response) => res.json({success:true,data:await reportsService.vatSummary(req.user!.organizationId,parseDate(req.query.start),parseDate(req.query.end,true))})
};
