import { NextRequest,NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { getAdminDb } from "@/lib/supabase";
export const runtime="nodejs";
export async function POST(req:NextRequest) {
 const body=await req.json().catch(()=>({}));
 const user=verifyTelegramInitData(String(body.initData||""));
 if(!user)return NextResponse.json({ok:false,error:"Open WHITE CODE from its Telegram bot to sign in."},{status:401});
 try {
  const db=getAdminDb();
  const {data,error}=await db.from("students").select("id,telegram_user_id,display_name,status,access_type,created_at").eq("telegram_user_id",user.id).maybeSingle();
  if(error)throw error;
  return NextResponse.json({ok:true,telegramUser:{id:user.id,firstName:user.first_name||"",lastName:user.last_name||"",username:user.username||"",photoUrl:user.photo_url||""},student:data});
 } catch(e) { console.error(e); return NextResponse.json({ok:false,error:"Database is not configured yet."},{status:503}); }
}