import {Organization} from "./model";export const organizationService={get:(organizationId:string)=>Organization.findById(organizationId).lean()};
