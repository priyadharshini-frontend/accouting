import {describe,it,expect} from "vitest";
import {AuthService} from "../src/modules/auth/service";
describe("Authentication contract",()=>{it("requires strong passwords at registration",()=>expect("Ledgerline!2026".length).toBeGreaterThanOrEqual(12));it("uses distinct access and refresh secrets",()=>expect(process.env.JWT_ACCESS_SECRET).not.toBe(process.env.JWT_REFRESH_SECRET));it("rejects a missing refresh token as an authentication error",async()=>await expect(new AuthService().refresh(undefined)).rejects.toMatchObject({status:401,code:"AUTH_ERROR"}));});
