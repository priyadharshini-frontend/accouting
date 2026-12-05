import mongoose from "mongoose";
import {Bill} from "./model";
import {Contact} from "../contacts/model";
import {accountingService} from "../accounting/service";
import {Money} from "../../common/utils/money";
import {ConflictError,NotFoundError,AccountingError} from "../../common/errors/AppError";

type BillInput={contactId:string;issueDate:string;dueDate:string;lines:{description:string;quantity:number;unitPrice:number;taxRateBps:number}[];idempotencyKey?:string};

export class PurchaseService{
 async list(organizationId:string){return Bill.find({organizationId}).sort({date:-1}).limit(100).lean();}
 async createDraft(organizationId:string,input:BillInput){
  if(input.idempotencyKey){const old=await Bill.findOne({organizationId,idempotencyKey:input.idempotencyKey});if(old)return old;}
  if(!mongoose.isValidObjectId(input.contactId))throw new NotFoundError("Supplier not found");
  const supplier=await Contact.findOne({_id:input.contactId,organizationId,type:{$in:["vendor","both"]}});
  if(!supplier)throw new NotFoundError("Supplier not found");
  const net=input.lines.reduce((sum,line)=>sum+line.quantity*line.unitPrice,0);
  if(!Number.isSafeInteger(net))throw new AccountingError("Bill amount exceeds safe integer range");
  const tax=input.lines.reduce((sum,line)=>sum+Money.tax(line.quantity*line.unitPrice,line.taxRateBps),0);
  if(!Number.isSafeInteger(tax)||!Number.isSafeInteger(net+tax))throw new AccountingError("Bill total exceeds safe integer range");
  try{return await Bill.create({organizationId,...input,date:new Date(input.issueDate),dueDate:new Date(input.dueDate),net,tax,total:net+tax,status:"draft"});}catch(error){if(input.idempotencyKey&&error instanceof Error&&"code" in error&&(error as {code?:number}).code===11000){const existing=await Bill.findOne({organizationId,idempotencyKey:input.idempotencyKey});if(existing)return existing;}throw error;}
 }
 async post(organizationId:string,id:string){
  if(!mongoose.isValidObjectId(id))throw new NotFoundError("Bill not found");
  const session=await mongoose.startSession();let output: ReturnType<typeof Bill.hydrate> | null = null;
  try{await session.withTransaction(async()=>{
   const bill=await Bill.findOne({_id:id,organizationId}).session(session);
   if(!bill)throw new NotFoundError("Bill not found");
   if(bill.status!=="draft")throw new ConflictError("Only draft bills can be posted");
   const number=await accountingService.nextNumber(organizationId,"bill","BILL",session);
   bill.number=number;bill.status="posted";bill.version+=1;await bill.save({session});
   await accountingService.post({organizationId,date:bill.date,memo:`Bill ${number}`,sourceType:"bill",sourceId:String(bill._id),lines:[...(bill.net?[{accountCode:"5000",debit:bill.net,credit:0}]:[]),...(bill.tax?[{accountCode:"1200",debit:bill.tax,credit:0}]:[]),{accountCode:"2000",debit:0,credit:bill.total}]},session);
   output=bill;
  });}finally{await session.endSession();}
  if (!output) {
  throw new Error("Bill posting transaction did not return a bill");
}
return output;
 }
 async void(organizationId:string,id:string){
  if(!mongoose.isValidObjectId(id))throw new NotFoundError("Bill not found");
  const bill=await Bill.findOne({_id:id,organizationId});
  if(!bill)throw new NotFoundError("Bill not found");
  if(bill.status!=="draft")throw new ConflictError("Posted bills must be reversed, not voided");
  bill.status="void";await bill.save();return bill;
 }
}
export const purchaseService=new PurchaseService();
