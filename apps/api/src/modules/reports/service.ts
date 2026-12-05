import mongoose from "mongoose";
import { JournalLine, Account } from "../accounting/models";
export class ReportsService {
 async trialBalance(org:string,start?:Date,end?:Date){
  const match:Record<string,unknown>={organizationId:new mongoose.Types.ObjectId(org)}; if(start||end)match.date={...(start?{$gte:start}:{}),...(end?{$lte:end}:{})};
  const totals=await JournalLine.aggregate([{$match:match},{$group:{_id:"$accountCode",debit:{$sum:"$debit"},credit:{$sum:"$credit"}}},{$sort:{_id:1}}]);
  const accounts=await Account.find({organizationId:org}).lean(); const byCode=new Map(accounts.map(a=>[a.code,a]));
  return totals.map(t=>{const account=byCode.get(t._id);const net=t.debit-t.credit;const debitBalance=["asset","expense"].includes(account?.type??"")?net:Math.max(net,0);const creditBalance=["liability","equity","income"].includes(account?.type??"")?-net:Math.max(-net,0);return {code:t._id,name:account?.name??t._id,type:account?.type??"unknown",debit:t.debit,credit:t.credit,balance:net,debitBalance,creditBalance};});
 }
 async profitLoss(org:string,start?:Date,end?:Date){const rows=await this.trialBalance(org,start,end);return rows.filter(r=>r.type==="income"||r.type==="expense").map(r=>({...r,amount:r.type==="income"?r.credit-r.debit:r.debit-r.credit}));}
 async balanceSheet(org:string,asOf?:Date){const rows=await this.trialBalance(org,undefined,asOf);const balanceRows=rows.filter(r=>["asset","liability","equity"].includes(r.type)).map(r=>({...r,amount:r.type==="asset"?r.debit-r.credit:r.credit-r.debit}));const currentEarnings=rows.filter(r=>r.type==="income"||r.type==="expense").reduce((sum,r)=>sum+(r.credit-r.debit),0);if(currentEarnings!==0)balanceRows.push({code:"CURRENT_EARNINGS",name:"Current earnings",type:"equity",debit:0,credit:0,balance:0,debitBalance:0,creditBalance:0,amount:currentEarnings});return balanceRows;}
 async vatSummary(org:string,start?:Date,end?:Date){const rows=await this.trialBalance(org,start,end);return {vatPayable:rows.find(r=>r.code==="2100")?.creditBalance??0,vatReceivable:rows.find(r=>r.code==="1200")?.debitBalance??0,netVatPayable:(rows.find(r=>r.code==="2100")?.creditBalance??0)-(rows.find(r=>r.code==="1200")?.debitBalance??0),currency:"SAR",disclaimer:"Accounting summary only; not a ZATCA filing or certified VAT return."};}
}
export const reportsService=new ReportsService();
