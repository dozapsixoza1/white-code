import { NextRequest,NextResponse } from "next/server";
import { randomBytes,createHash,timingSafeEqual } from "node:crypto";
import { getAdminDb } from "@/lib/supabase";
export const runtime="nodejs";
function authorized(req:NextRequest) {
 const expected=process.env.ADMIN_API_KEY||"", supplied=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 if(!expected||!supplied)return false; const a=Buffer.from(expected),b=Buffer.from(supplied);
 return a.length===b.length&&timingSafeEqual(a,b);
}
export async function GET(req:NextRequest) {
 if(!authorized(req))return NextResponse.json({ok:false},{status:401});
 try { const {data,error}=await getAdminDb().from("tickets").select("id,code_hint,redeemed_at,created_at,redeemed_by").order("created_at",{ascending:false}).limit(100); if(error)throw error; return NextResponse.json({ok:true,tickets:data}); }
 catch(e) { console.error(e); return NextResponse.json({ok:false},{status:503}); }
}
export async function POST(req:NextRequest) {
 if(!authorized(req))return NextResponse.json({ok:false},{status:401});
 const body=await req.json().catch(()=>({})), count=Math.max(1,Math.min(100,Number(body.count)||1));
 try {
  const db=getAdminDb(), tickets=Array.from({length:count},()=>{const code="WC-"+randomBytes(3).toString("hex").toUpperCase()+"-"+randomBytes(4).toString("hex").toUpperCase();return {code,code_hash:createHash("sha256").update(code).digest("hex"),code_hint:code.slice(-4)};});
  const {error}=await db.from("tickets").insert(tickets.map(({code,...row})=>row)); if(error)throw error;
  return NextResponse.json({ok:true,codes:tickets.map(t=>t.code)});
 } catch(e) { console.error(e); return NextResponse.json({ok:false,error:"Could not create tickets."},{status:503}); }
}