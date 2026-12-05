import { RequestHandler } from "express"; import { ForbiddenError } from "../errors/AppError";
export const allowRoles=(...roles:string[]):RequestHandler=>(req,_res,next)=>{if(!req.user||!roles.includes(req.user.role))return next(new ForbiddenError());next();};
