import {Schema,model,models} from "mongoose";
const billSchema=new Schema({organizationId:{type:Schema.Types.ObjectId,required:true},number:String,contactId:{type:Schema.Types.ObjectId,required:true},date:{type:Date,required:true},dueDate:{type:Date,required:true},lines:[{description:String,quantity:Number,unitPrice:Number,taxRateBps:Number}],net:Number,tax:Number,total:Number,paidAmount:{type:Number,default:0},status:{type:String,enum:["draft","posted","void"],default:"draft"},version:{type:Number,default:0},idempotencyKey:String},{timestamps:true});
billSchema.index({organizationId:1,number:1},{unique:true,partialFilterExpression:{number:{$type:"string"}}});
billSchema.index({organizationId:1,idempotencyKey:1},{unique:true,partialFilterExpression:{idempotencyKey:{$type:"string"}}});
export const Bill=models.Bill??model("Bill",billSchema);
const expenseSchema=new Schema({organizationId:Schema.Types.ObjectId,date:Date,description:String,amount:Number,tax:Number,accountCode:String},{timestamps:true});expenseSchema.index({organizationId:1,date:1});export const Expense=models.Expense??model("Expense",expenseSchema);
