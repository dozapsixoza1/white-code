import { NextRequest,NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { getAdminDb } from "@/lib/supabase";
export const runtime="nodejs";
export async function GET(req:NextRequest) {
 const user=verifyTelegramInitData(req.headers.get("x-telegram-init-data")||"");
 if(!user)return NextResponse.json({ok:false},{status:401});
 try {
  const db=getAdminDb(),{data:student}=await db.from("students").select("id,status").eq("telegram_user_id",user.id).maybeSingle();
  if(!student)return NextResponse.json({ok:true,completed:[]});
  const {data,error}=await db.from("lesson_progress").select("lesson_id").eq("student_id",student.id);
  if(error)throw error;return NextResponse.json({ok:true,completed:(data||[]).map(x=>x.lesson_id)});
 } catch(e) { console.error(e);return NextResponse.json({ok:false},{status:503}); }
}
export async function POST(req:NextRequest) {
 const body=await req.json().catch(()=>({})),user=verifyTelegramInitData(String(body.initData||""));
 if(!user)return NextResponse.json({ok:false},{status:401});
 if(typeof body.lessonId!=="string")return NextResponse.json({ok:false},{status:400});
 try {
  const db=getAdminDb(),{data:student}=await db.from("students").select("id,status").eq("telegram_user_id",user.id).maybeSingle();
  if(!student||student.status!=="active")return NextResponse.json({ok:false,error:"Activate a ticket or pass first."},{status:403});
  const {error}=await db.from("lesson_progress").upsert({student_id:student.id,lesson_id:body.lessonId,completed_at:new Date().toISOString()},{onConflict:"student_id,lesson_id"});
  if(error)throw error;return NextResponse.json({ok:true});
 } catch(e) { console.error(e);return NextResponse.json({ok:false},{status:503}); }
}