export type Role = "Owner" | "Admin" | "Accountant" | "Viewer";
export type Currency = "SAR";
export interface ApiEnvelope<T> { success:boolean; data:T; }
export interface Money { minor:number; currency:Currency; }
export interface SessionUser { id:string; name:string; email:string; role:Role; organizationId:string; organizationName:string; }
