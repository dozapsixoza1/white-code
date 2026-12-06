import { NextRequest,NextResponse } from "next/server";
export const runtime="nodejs";
export async function POST(req:NextRequest) {
 const secret=process.env.TELEGRAM_WEBHOOK_SECRET;
 if(secret&&req.headers.get("x-telegram-bot-api-secret-token")!==secret)return NextResponse.json({ok:false},{status:401});
 const update=await req.json().catch(()=>null), message=update?.message, chatId=message?.chat?.id;
 if(!chatId)return NextResponse.json({ok:true});
 const token=process.env.TELEGRAM_BOT_TOKEN; if(!token)return NextResponse.json({ok:true,configured:false});
 const text=String(message.text||""), appUrl=process.env.NEXT_PUBLIC_SITE_URL||"";
 let reply="Welcome to WHITE CODE. Open the academy to continue learning.", keyboard:object|undefined;
 if(text.startsWith("/start")) {
  reply="WHITE CODE — Fullstack Academy\n\nLearn at your own pace, complete practical tasks and track your progress.";
  keyboard={inline_keyboard:[[{text:"OPEN WHITE CODE",web_app:{url:appUrl}}]]};
 } else if(text.startsWith("/help")) reply="Use OPEN WHITE CODE to access your lessons, practice and profile.";
 await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:chatId,text:reply,reply_markup:keyboard})});
 return NextResponse.json({ok:true});
}