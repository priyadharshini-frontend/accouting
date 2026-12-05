import {Request,Response} from "express";import {authService} from "./service";import {env} from "../../config/env";
const cookieOptions={httpOnly:true,secure:env.COOKIE_SECURE==="true",sameSite:"strict" as const,path:"/api/auth"};
export const authController={
 register:async(req:Request,res:Response)=>{const result=await authService.register(req.body);res.cookie("ll_refresh",result.refreshToken,{...cookieOptions,maxAge:env.REFRESH_TOKEN_DAYS*86400000});res.status(201).json({success:true,data:{accessToken:result.accessToken,user:result.user}});},
 login:async(req:Request,res:Response)=>{const result=await authService.login(req.body.email,req.body.password);res.cookie("ll_refresh",result.refreshToken,{...cookieOptions,maxAge:env.REFRESH_TOKEN_DAYS*86400000});res.json({success:true,data:{accessToken:result.accessToken,user:result.user}});},
 refresh:async(req:Request,res:Response)=>{const result=await authService.refresh(req.cookies.ll_refresh);res.cookie("ll_refresh",result.refreshToken,{...cookieOptions,maxAge:env.REFRESH_TOKEN_DAYS*86400000});res.json({success:true,data:{accessToken:result.accessToken,user:result.user}});},
 logout:async(req:Request,res:Response)=>{await authService.logout(req.cookies.ll_refresh);res.clearCookie("ll_refresh",cookieOptions);res.json({success:true,data:{loggedOut:true}});},
 changePassword:async(req:Request,res:Response)=>{await authService.changePassword(req.user!.id,req.body.currentPassword,req.body.newPassword);res.clearCookie("ll_refresh",cookieOptions);res.json({success:true,data:{changed:true}});}
};
