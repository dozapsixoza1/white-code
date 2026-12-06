import { NextRequest,NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { getAdminDb } from "@/lib/supabase";
export const runtime="nodejs";
export async function GET(req:NextRequest) {
 const user=verifyTelegramInitData(req.headers.get("x-telegram-init-data")||"");
 if(!user)return NextResponse.json({ok:false},{status:401});
 try {
  const db=getAdminDb(),{data:student,error:studentError}=await db.from("students").select("id,status").eq("telegram_user_id",user.id).maybeSingle();
  if(studentError)throw studentError;
  let query=db.from("lessons").select("id,module_slug,title,description,content,position,duration_minutes,is_free").eq("published",true).order("position");
  if(!student||student.status!=="active")query=query.eq("is_free",true);
  const {data,error}=await query;if(error)throw error;
  return NextResponse.json({ok:true,lessons:data||[],hasAccess:!!student&&student.status==="active"});
 } catch(e) { console.error(e);return NextResponse.json({ok:false,error:"Lessons are not configured yet."},{status:503}); }
}