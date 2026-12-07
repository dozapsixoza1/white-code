import { NextRequest,NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mentionHtml,sendTracked,telegramCall } from "@/lib/telegram-bot";

export const runtime="nodejs";
export const maxDuration=60;

function authorized(req:NextRequest){
 const secret=process.env.CRON_SECRET||"";
 const supplied=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 return !!secret&&secret.length>=24&&secret===supplied;
}
const groupId=()=>process.env.TELEGRAM_CHAT_ID||"";
const hours=(n:number)=>n*60*60*1000;

export async function GET(req:NextRequest){
 if(!authorized(req))return NextResponse.json({ok:false},{status:401});
 if(!process.env.TELEGRAM_BOT_TOKEN)return NextResponse.json({ok:false,error:"Bot is not configured."},{status:503});
 const now=new Date();
 const report={trialWarnings:0,subscriptionWarnings:0,expired:0,classReminders:0,assignmentReminders:0,errors:0};
 const students=await prisma.student.findMany({
  where:{status:"active",subscriptionStatus:"trial",trialEndsAt:{lte:now},trialReminderSentAt:null,telegramUserId:{not:null}},
  take:100,orderBy:{trialEndsAt:"asc"}
 });
 for(const s of students){
  if(!s.telegramUserId||!s.trialEndsAt)continue;
  const name=s.displayName||"Student";
  const until=s.graceEndsAt||new Date(s.trialEndsAt.getTime()+hours(12));
  const stamp=until.toLocaleString("ru-RU",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Yerevan"});
  const dm="⏳ WHITE CODE — пробный период завершён. Оплати выбранный тариф в Mini App в течение следующих 12 часов, до "+stamp+". Если оплата не будет подтверждена, доступ к учебной группе будет приостановлен.";
  const group="⚠️ <b>WHITE CODE — требуется продление доступа</b>\n"+mentionHtml(s.telegramUserId,name)+", твой пробный период завершён. У тебя есть ещё до 12 часов, чтобы оформить доступ через Mini App. Срок: <b>"+stamp+"</b>.";
  const a=await sendTracked({kind:"trial_expired_dm",dedupeKey:"trial-expired-dm:"+s.id,text:dm,chatId:s.telegramUserId.toString(),studentId:s.id,telegramUserId:s.telegramUserId});
  const b=groupId()?await sendTracked({kind:"trial_expired_group",dedupeKey:"trial-expired-group:"+s.id,text:group,chatId:groupId(),studentId:s.id,telegramUserId:s.telegramUserId,parseMode:"HTML"}):false;
  if(a||b){await prisma.student.update({where:{id:s.id},data:{trialReminderSentAt:now,graceEndsAt:s.graceEndsAt||new Date(s.trialEndsAt.getTime()+hours(12))}});report.trialWarnings++;}
  else report.errors++;
 }

 // Warn paid students 24 hours before their current subscription expires.
 const renewals=await prisma.student.findMany({
  where:{status:"active",subscriptionStatus:"active",subscriptionEndsAt:{gt:now,lte:new Date(now.getTime()+hours(24))},subscriptionReminderSentAt:null,telegramUserId:{not:null}},
  take:100,orderBy:{subscriptionEndsAt:"asc"}
 });
 for(const s of renewals){
  if(!s.telegramUserId||!s.subscriptionEndsAt)continue;
  const name=s.displayName||"Student";
  const stamp=s.subscriptionEndsAt.toLocaleString("ru-RU",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Yerevan"});
  const dm="🔔 WHITE CODE — подписка "+(s.subscriptionPlan||"").toUpperCase()+" заканчивается "+stamp+". Проверь регулярное продление в Telegram Stars, чтобы не потерять доступ.";
  const group="🔔 <b>WHITE CODE — скоро заканчивается подписка</b>\n"+mentionHtml(s.telegramUserId,name)+", доступ оплачен до <b>"+stamp+"</b>. Проверь продление в Telegram Stars.";
  const a=await sendTracked({kind:"subscription_expiry_dm",dedupeKey:"subscription-expiry-dm:"+s.id+":"+s.subscriptionEndsAt.getTime(),text:dm,chatId:s.telegramUserId.toString(),studentId:s.id,telegramUserId:s.telegramUserId});
  const b=groupId()?await sendTracked({kind:"subscription_expiry_group",dedupeKey:"subscription-expiry-group:"+s.id+":"+s.subscriptionEndsAt.getTime(),text:group,chatId:groupId(),studentId:s.id,telegramUserId:s.telegramUserId,parseMode:"HTML"}):false;
  if(a||b){await prisma.student.update({where:{id:s.id},data:{subscriptionReminderSentAt:now}});report.subscriptionWarnings++;}
  else report.errors++;
 }

 // Enforcement is deliberately opt-in until the owner enables it after testing payment and re-entry flows.
 if(process.env.SUBSCRIPTION_ENFORCEMENT_ENABLED==="true"&&groupId()){
  const due=await prisma.student.findMany({where:{status:"active",graceEndsAt:{lte:now},OR:[{subscriptionEndsAt:null},{subscriptionEndsAt:{lte:now}}]},take:100});
  for(const s of due){
   if(!s.telegramUserId)continue;
   const ban=await telegramCall("banChatMember",{chat_id:groupId(),user_id:s.telegramUserId.toString(),revoke_messages:false});
   if(!ban.ok){report.errors++;continue;}
   await prisma.student.update({where:{id:s.id},data:{status:"blocked",accessType:"expired",subscriptionStatus:"expired"}});
   await sendTracked({kind:"access_expired_dm",dedupeKey:"access-expired:"+s.id,text:"Доступ к учебной группе WHITE CODE приостановлен: пробный период и дополнительное время завершились без подтверждённой оплаты. После оформления доступа бот отправит новую ссылку.",chatId:s.telegramUserId.toString(),studentId:s.id,telegramUserId:s.telegramUserId});
   report.expired++;
  }
 }

 const sessions=await prisma.session.findMany({where:{status:"scheduled",startsAt:{gte:new Date(now.getTime()+hours(23)),lte:new Date(now.getTime()+hours(25))}},take:30});
 for(const s of sessions){
  if(!groupId())break;
  const text="📅 <b>Напоминание о занятии WHITE CODE</b>\n"+s.titleRu+"\nНачало: "+s.startsAt.toLocaleString("ru-RU",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Yerevan"})+"\n"+(s.descriptionRu||s.description||"");
  if(await sendTracked({kind:"class_24h",dedupeKey:"class-24h:"+s.id,text,chatId:groupId(),parseMode:"HTML"}))report.classReminders++;
 }
 const soonSessions=await prisma.session.findMany({where:{status:"scheduled",startsAt:{gte:new Date(now.getTime()+50*60*1000),lte:new Date(now.getTime()+70*60*1000)}},take:30});
 for(const s of soonSessions){
  if(!groupId())break;
  const text="⏰ <b>Занятие WHITE CODE начнётся примерно через час</b>\\n"+s.titleRu+"\\nНачало: "+s.startsAt.toLocaleString("ru-RU",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Yerevan"});
  if(await sendTracked({kind:"class_1h",dedupeKey:"class-1h:"+s.id,text,chatId:groupId(),parseMode:"HTML"}))report.classReminders++;
 }
 const dueAssignments=await prisma.assignment.findMany({where:{published:true,dueAt:{gte:new Date(now.getTime()+hours(23)),lte:new Date(now.getTime()+hours(25))}},take:30});
 for(const a of dueAssignments){
  if(!groupId())break;
  const text="📝 <b>Напоминание о задании</b>\n"+a.titleRu+"\nСрок сдачи: "+a.dueAt!.toLocaleString("ru-RU",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Yerevan"})+"\n"+(a.descriptionRu||a.description||"");
  if(await sendTracked({kind:"assignment_24h",dedupeKey:"assignment-24h:"+a.id,text,chatId:groupId(),parseMode:"HTML"}))report.assignmentReminders++;
 }
 return NextResponse.json({ok:true,report,checkedAt:now.toISOString()});
}
