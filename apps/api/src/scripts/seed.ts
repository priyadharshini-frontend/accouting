import { connectDatabase } from "../config/db";
import { Organization } from "../modules/organizations/model";
import { User } from "../modules/auth/model";
import { accountingService } from "../modules/accounting/service";
import argon2 from "argon2";
import { env } from "../config/env";
async function seed(){
 if(env.NODE_ENV === "production") throw new Error("The demo seed script is disabled in production");
 await connectDatabase();
 let org=await Organization.findOne({name:"Ledgerline Demo LLC"});
 if(!org) org=await Organization.create({name:"Ledgerline Demo LLC",currency:"SAR",vatRateBps:1500});
 const email=process.env.DEMO_EMAIL??"demo@ledgerline.sa"; const password=process.env.DEMO_PASSWORD??"Ledgerline!2026";
 let user=await User.findOne({email});
 if(!user) await User.create({organizationId:org._id,name:"Demo Owner",email,passwordHash:await argon2.hash(password,{type:argon2.argon2id}),role:"Owner"});
 await accountingService.seedAccounts(String(org._id));
 console.log(`Seed complete. Demo login: ${email}. Set a unique password before exposing this environment.`);
 await import("mongoose").then(m=>m.default.disconnect());
}
void seed().catch(async error=>{console.error(error);await import("mongoose").then(m=>m.default.disconnect());process.exit(1);});
