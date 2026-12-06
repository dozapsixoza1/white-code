import { NextRequest,NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
export const runtime="nodejs";
export async function POST(req:NextRequest) {
 const expected=process.env.ADMIN_API_KEY||"",supplied=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 const a=Buffer.from(expected),b=Buffer.from(supplied);
 if(!expected||a.length!==b.length||!timingSafeEqual(a,b))return NextResponse.json({ok:false},{status:401});
 const token=process.env.TELEGRAM_BOT_TOKEN,base=process.env.NEXT_PUBLIC_SITE_URL,secret=process.env.TELEGRAM_WEBHOOK_SECRET||"";
 if(!token||!base||secret.length<32)return NextResponse.json({ok:false,error:"Set the bot token, app URL and a random webhook secret of at least 32 characters."},{status:503});
 const api="https://api.telegram.org/bot"+token+"/";
 const hook=await fetch(api+"setWebhook",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({url:base.replace(/\/$/,"")+"/api/telegram/webhook",secret_token:secret,allowed_updates:["message"]})}).then(r=>r.json());
 if(!hook.ok)return NextResponse.json({ok:false,error:hook.description||"Telegram webhook setup failed."},{status:502});
 await fetch(api+"setMyCommands",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({commands:[{command:"start",description:"Open WHITE CODE academy"},{command:"help",description:"How to use the academy"}]})});
 await fetch(api+"setChatMenuButton",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({menu_button:{type:"web_app",text:"Open academy",web_app:{url:base}}})});
 return NextResponse.json({ok:true,message:"Telegram webhook and Mini App menu configured."});
}