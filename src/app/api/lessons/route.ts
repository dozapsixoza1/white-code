import { NextRequest,NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { getAdminDb } from "@/lib/supabase";
export const runtime="nodejs";
export async function GET(req:NextRequest) {
 if(!verifyTelegramInitData(req.headers.get("x-telegram-init-data")||""))return NextResponse.json({ok:false},{status:401});
 try {
  const {data,error}=await getAdminDb().from("lessons").select("id,module_slug,title,description,content,position,duration_minutes,is_free").eq("published",true).order("position");
  if(error)throw error; return NextResponse.json({ok:true,lessons:data||[]});
 } catch(e) { console.error(e); return NextResponse.json({ok:false,error:"Lessons are not configured yet."},{status:503}); }
}