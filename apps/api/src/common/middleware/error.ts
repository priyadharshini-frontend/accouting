import { ErrorRequestHandler } from "express";
import mongoose from "mongoose";
import { AppError } from "../errors/AppError";
import { logger } from "../../config/logger";
export const errorMiddleware: ErrorRequestHandler = (error, req, res, _next) => {
 let status = 500; let code = "INTERNAL_ERROR"; let message = "An unexpected error occurred"; let details: unknown;
 if (error instanceof AppError) { status = error.status; code = error.code; message = error.message; details = error.details; }
 else if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) { status = 400; code = "VALIDATION_ERROR"; message = "Submitted data is invalid"; }
 else if (error && typeof error === "object" && "code" in error && (error as {code?:number}).code === 11000) { status = 409; code = "CONFLICT"; message = "A record with the same unique value already exists"; }
 else if (error && typeof error === "object" && "status" in error && (error as {status?:number}).status === 400) { status = 400; code = "BAD_REQUEST"; message = "The request could not be parsed"; }
 const requestId = res.locals.requestId ?? req.header("x-request-id") ?? "unknown";
 if (status >= 500) logger.error({ err: error, requestId, method: req.method, path: req.path }, "Unhandled API error");
 res.status(status).json({ success: false, error: { code, message, ...(details !== undefined ? { details } : {}), requestId } });
};
