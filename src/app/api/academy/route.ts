import { NextRequest,NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";
export const runtime="nodejs";
export async function GET(req:NextRequest){
 const user=verifyTelegramInitData(req.headers.get("x-telegram-init-data")||"");
 if(!user)return NextResponse.json({ok:false},{status:401});
 try{
  const student=await prisma.student.findUnique({where:{telegramUserId:BigInt(user.id)}});
  if(!student||student.status!=="active")return NextResponse.json({ok:false,access:false},{status:403});
  const [sessions,assignments,announcements,submissions,attendance]=await Promise.all([
   prisma.session.findMany({where:{status:"scheduled",startsAt:{gte:new Date(Date.now()-86400000)}},orderBy:{startsAt:"asc"},take:30}),
   prisma.assignment.findMany({where:{published:true},orderBy:{createdAt:"desc"},take:50}),
   prisma.announcement.findMany({orderBy:[{pinned:"desc"},{createdAt:"desc"}],take:30}),
   prisma.submission.findMany({where:{studentId:student.id},select:{id:true,assignmentId:true,content:true,status:true,feedback:true,submittedAt:true}}),
   prisma.attendance.findMany({where:{studentId:student.id},select:{id:true,sessionId:true,status:true}})
  ]);
  let inviteUrl=student.inviteUrl || null;
  if(!inviteUrl && process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID){
   try{
    const inviteResponse=await fetch("https://api.telegram.org/bot"+process.env.TELEGRAM_BOT_TOKEN+"/createChatInviteLink",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:process.env.TELEGRAM_CHAT_ID,member_limit:1,expire_date:Math.floor(Date.now()/1000)+604800,name:"WHITE CODE "+user.id})});
    const inviteData=await inviteResponse.json();
    if(inviteData.ok){inviteUrl=inviteData.result.invite_link;await prisma.student.update({where:{id:student.id},data:{inviteUrl}});}
   }catch(e){console.error("invite link retry",e);}
  }
  return NextResponse.json({ok:true,student:{id:student.id,status:student.status,accessType:student.accessType,joinedAt:student.joinedAt?.toISOString()||null,inviteUrl,subscriptionPlan:student.subscriptionPlan,subscriptionStatus:student.subscriptionStatus,subscriptionEndsAt:student.subscriptionEndsAt?.toISOString()||null,trialEndsAt:student.trialEndsAt?.toISOString()||null,graceEndsAt:student.graceEndsAt?.toISOString()||null},sessions:sessions.map(x=>({...x,startsAt:x.startsAt.toISOString()})),assignments:assignments.map(x=>({...x,dueAt:x.dueAt?.toISOString()||null,createdAt:x.createdAt.toISOString()})),announcements:announcements.map(x=>({...x,createdAt:x.createdAt.toISOString()})),submissions:submissions.map(x=>({...x,submittedAt:x.submittedAt.toISOString()})),attendance});
 }catch(e){console.error("academy read",e);return NextResponse.json({ok:false},{status:503});}
}
export async function POST(req:NextRequest){
 const body=await req.json().catch(()=>({}));
 const user=verifyTelegramInitData(String(body.initData||""));
 if(!user)return NextResponse.json({ok:false},{status:401});
 if(typeof body.assignmentId!=="string"||typeof body.content!=="string"||body.content.trim().length<2||body.content.length>10000)return NextResponse.json({ok:false,error:"Add your answer (up to 10,000 characters)."},{status:400});
 try{
  const student=await prisma.student.findUnique({where:{telegramUserId:BigInt(user.id)}});
  if(!student||student.status!=="active")return NextResponse.json({ok:false},{status:403});
  const assignment=await prisma.assignment.findFirst({where:{id:body.assignmentId,published:true}});
  if(!assignment)return NextResponse.json({ok:false,error:"Assignment not found."},{status:404});
  const submission=await prisma.submission.upsert({where:{assignmentId_studentId:{assignmentId:assignment.id,studentId:student.id}},create:{assignmentId:assignment.id,studentId:student.id,content:body.content.trim()},update:{content:body.content.trim(),status:"submitted",feedback:"",submittedAt:new Date(),reviewedAt:null}});
  return NextResponse.json({ok:true,submissionId:submission.id});
 }catch(e){console.error("academy submit",e);return NextResponse.json({ok:false},{status:503});}
}
