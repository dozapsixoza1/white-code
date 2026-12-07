import { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
export function isAdminRequest(req:NextRequest){
 const expected=process.env.ADMIN_API_KEY||"";
 const supplied=(req.headers.get("authorization")||"").replace(/^Bearer\\s+/i,"");
 const a=Buffer.from(expected),b=Buffer.from(supplied);
 return !!expected&&a.length===b.length&&timingSafeEqual(a,b);
}
