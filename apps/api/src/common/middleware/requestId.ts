import { randomUUID } from "node:crypto"; import { RequestHandler } from "express";
export const requestId:RequestHandler=(req,res,next)=>{const id=req.header("x-request-id")?.slice(0,100)||randomUUID();res.setHeader("x-request-id",id);res.locals.requestId=id;next();};
