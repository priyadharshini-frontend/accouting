export class AppError extends Error { constructor(public status:number,public code:string,message:string,public details?:unknown){super(message);this.name="AppError";} }
export class ValidationError extends AppError {constructor(message="Validation failed",details?:unknown){super(400,"VALIDATION_ERROR",message,details);}}
export class AuthError extends AppError {constructor(message="Authentication required"){super(401,"AUTH_ERROR",message);}}
export class ForbiddenError extends AppError {constructor(message="Insufficient permissions"){super(403,"FORBIDDEN",message);}}
export class NotFoundError extends AppError {constructor(message="Resource not found"){super(404,"NOT_FOUND",message);}}
export class ConflictError extends AppError {constructor(message="Resource conflict"){super(409,"CONFLICT",message);}}
export class AccountingError extends AppError {constructor(message:string,details?:unknown){super(422,"ACCOUNTING_ERROR",message,details);}}
