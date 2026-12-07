import { prisma } from "@/lib/prisma";

const token = () => process.env.TELEGRAM_BOT_TOKEN || "";
export async function telegramCall<T=any>(method:string, body:Record<string,unknown>):Promise<{ok:boolean;result?:T;description?:string}>{
  const t=token();
  if(!t) return {ok:false,description:"TELEGRAM_BOT_TOKEN is missing"};
  try{
    const response=await fetch("https://api.telegram.org/bot"+t+"/"+method,{
      method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),cache:"no-store"
    });
    return await response.json();
  }catch(error){return {ok:false,description:error instanceof Error?error.message:"Telegram request failed"};}
}
export async function sendTracked(input:{kind:string;dedupeKey:string;text:string;chatId:string|number;studentId?:string|null;telegramUserId?:bigint|null;parseMode?:"HTML"}){
  const existing=await prisma.botNotification.findUnique({where:{dedupeKey:input.dedupeKey}});
  if(existing?.status==="sent") return true;
  const record=existing
    ? await prisma.botNotification.update({where:{id:existing.id},data:{status:"pending",error:null}})
    : await prisma.botNotification.create({data:{kind:input.kind,dedupeKey:input.dedupeKey,studentId:input.studentId||null,telegramUserId:input.telegramUserId||null,status:"pending"}});
  const result=await telegramCall("sendMessage",{chat_id:input.chatId,text:input.text, ...(input.parseMode?{parse_mode:input.parseMode}:{}),disable_web_page_preview:true});
  await prisma.botNotification.update({where:{id:record.id},data:{status:result.ok?"sent":"failed",error:result.ok?null:(result.description||"Telegram send failed").slice(0,1000),sentAt:result.ok?new Date():null}});
  return result.ok;
}
export function mentionHtml(userId:bigint,name:string){
  const safe=name.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]||c));
  return '<a href="tg://user?id='+userId.toString()+'">'+safe+'</a>';
}
