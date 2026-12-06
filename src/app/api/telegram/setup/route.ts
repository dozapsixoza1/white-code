import { NextRequest,NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
export const runtime="nodejs";
export async function POST(req:NextRequest) {
 const expected=process.env.ADMIN_API_KEY||"",supplied=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 const a=Buffer.from(expected),b=Buffer.from(supplied);
 if(!expected||a.length!==b.length||!timingSafeEqual(a,b))return NextResponse.json({ok:false},{status:401});
 const token=process.env.TELEGRAM_BOT_TOKEN,base=process.env.NEXT_PUBLIC_SITE_URL;
 if(!token||!base)return NextResponse.json({ok:false,error:"Set TELEGRAM_BOT_TOKEN and NEXT_PUBLIC_SITE_URL first."},{status:503});
 const secret=process.env.TELEGRAM_WEBHOOK_SECRET||"";
 const result=await fetch("https://api.telegram.org/bot"+token+"/setWebhook",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({url:base.replace(/\/$/,"")+"/api/telegram/webhook",secret_token:secret||undefined,allowed_updates:["message"]})}).then(r=>r.json());
 if(!result.ok)return NextResponse.json({ok:false,error:result.description||"Telegram webhook setup failed."},{status:502});
 return NextResponse.json({ok:true,message:"Telegram webhook configured."});
}