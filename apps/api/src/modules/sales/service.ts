import mongoose from "mongoose";import {Invoice} from "./model";import {accountingService} from "../accounting/service";import {Money} from "../../common/utils/money";import {NotFoundError,ConflictError,AccountingError} from "../../common/errors/AppError";import {Contact} from "../contacts/model";import {Organization} from "../organizations/model";
export class SalesService{
 async createDraft(org:string,input:{contactId:string;issueDate:string;dueDate:string;lines:{description:string;quantity:number;unitPrice:number;taxRateBps:number}[];idempotencyKey?:string}){if(input.idempotencyKey){const old=await Invoice.findOne({organizationId:org,idempotencyKey:input.idempotencyKey});if(old)return old;}if(!mongoose.isValidObjectId(input.contactId))throw new NotFoundError("Customer not found");const customer=await Contact.findOne({_id:input.contactId,organizationId:org,type:{$in:["customer","both"]}});if(!customer)throw new NotFoundError("Customer not found");const net=input.lines.reduce((s,l)=>s+l.quantity*l.unitPrice,0);if(!Number.isSafeInteger(net))throw new AccountingError("Invoice amount exceeds safe integer range");const tax=input.lines.reduce((s,l)=>s+Money.tax(l.quantity*l.unitPrice,l.taxRateBps),0);if(!Number.isSafeInteger(tax)||!Number.isSafeInteger(net+tax))throw new AccountingError("Invoice total exceeds safe integer range");try{return await Invoice.create({organizationId:org,...input,issueDate:new Date(input.issueDate),dueDate:new Date(input.dueDate),net,tax,total:net+tax});}catch(error){if(input.idempotencyKey&&error instanceof Error&&"code" in error&&(error as {code?:number}).code===11000){const existing=await Invoice.findOne({organizationId:org,idempotencyKey:input.idempotencyKey});if(existing)return existing;}throw error;}}
 async post(org:string,id:string){const session=await mongoose.startSession();let output: ReturnType<typeof Invoice.hydrate> | null = null;try{await session.withTransaction(async()=>{const invoice=await Invoice.findOne({_id:id,organizationId:org}).session(session);if(!invoice)throw new NotFoundError("Invoice not found");if(invoice.status!=="draft")throw new ConflictError("Only draft invoices can be posted");const number=await accountingService.nextNumber(org,"invoice","INV",session);invoice.number=number;invoice.status="posted";invoice.version+=1;await invoice.save({session});await accountingService.post({organizationId:org,date:invoice.issueDate,memo:`Invoice ${number}`,sourceType:"invoice",sourceId:String(invoice._id),lines:[{accountCode:"1100",debit:invoice.total,credit:0},{accountCode:"4000",debit:0,credit:invoice.net},...(invoice.tax?[{accountCode:"2100",debit:0,credit:invoice.tax}]:[])]},session);output=invoice;});}finally{await session.endSession();}if (!output) {
  throw new Error("Invoice posting transaction did not return an invoice");
}
return output;}
 async void(org:string,id:string){const invoice=await Invoice.findOne({_id:id,organizationId:org});if(!invoice)throw new NotFoundError("Invoice not found");if(invoice.status!=="draft")throw new ConflictError("Posted invoices must be reversed, not voided");invoice.status="void";await invoice.save();return invoice;}
//  async get(org:string,id:string){
//   if(!mongoose.isValidObjectId(id))throw new NotFoundError("Invoice not found");
//   const invoice=await Invoice.findOne({_id:id,organizationId:org}).lean();
//   if(!invoice)throw new NotFoundError("Invoice not found");
//   const [customer,organization]=await Promise.all([
//    invoice.contactId?Contact.findOne({_id:invoice.contactId,organizationId:org}).select("name email phone address vatNumber").lean():null,
//    Organization.findById(org).select("name address phone vatNumber currency").lean()
//   ]);
//   return {invoice,customer,organization};
//  }


async get(org: string, id: string) {
  if (!mongoose.isValidObjectId(id)) {
    throw new NotFoundError("Invoice not found");
  }

  const invoice = (await Invoice.findOne({
    _id: id,
    organizationId: org
  }).lean().exec()) as unknown as (
    Record<string, unknown> & {
      contactId?: mongoose.Types.ObjectId | string | null;
    }
  ) | null;

  if (!invoice) {
    throw new NotFoundError("Invoice not found");
  }

  const [customer, organization] = await Promise.all([
    invoice.contactId
      ? Contact.findOne({
          _id: invoice.contactId,
          organizationId: org
        })
          .select("name email phone address vatNumber")
          .lean()
      : null,

    Organization.findById(org)
      .select("name address phone vatNumber currency")
      .lean()
  ]);

  return {
    invoice,
    customer,
    organization
  };
}

 async list(org:string){return Invoice.find({organizationId:org}).sort({createdAt:-1}).limit(100).lean();}
}
export const salesService=new SalesService();
