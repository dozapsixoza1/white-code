import { NextRequest,NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin";
export const runtime="nodejs";
export async function GET(req:NextRequest){
 if(!isAdminRequest(req))return NextResponse.json({ok:false,error:"Admin authorization failed."},{status:401});
 try{
  const [students,sessions,assignments,submissions,announcements,tickets,counts,studentCount,submissionCount,orders]=await Promise.all([
   prisma.student.findMany({orderBy:{createdAt:"desc"},take:250,select:{id:true,telegramUserId:true,displayName:true,status:true,accessType:true,joinedAt:true,createdAt:true,inviteUrl:true,subscriptionPlan:true,subscriptionStatus:true,subscriptionEndsAt:true}}),
   prisma.session.findMany({orderBy:{startsAt:"desc"},take:60,include:{_count:{select:{attendance:true}},attendance:{select:{studentId:true,status:true}}}}),
   prisma.assignment.findMany({orderBy:{createdAt:"desc"},take:60,include:{_count:{select:{submissions:true}}}}),
   prisma.submission.findMany({orderBy:{submittedAt:"desc"},take:100,include:{student:{select:{displayName:true,telegramUserId:true}},assignment:{select:{title:true,titleRu:true}}}}),
   prisma.announcement.findMany({orderBy:{createdAt:"desc"},take:50}),
   prisma.ticket.count(),
   prisma.student.groupBy({by:["status"],_count:{_all:true}}),
   prisma.student.count(),
   prisma.submission.count(),
   prisma.order.findMany({orderBy:{createdAt:"desc"},take:50,select:{id:true,code:true,plan:true,amountStars:true,currency:true,status:true,telegramUserId:true,createdAt:true,paidAt:true}})
  ]);
  return NextResponse.json({ok:true,students:students.map(s=>({...s,telegramUserId:s.telegramUserId?.toString()||null,createdAt:s.createdAt.toISOString(),joinedAt:s.joinedAt?.toISOString()||null})),sessions:sessions.map(s=>({...s,startsAt:s.startsAt.toISOString(),createdAt:s.createdAt.toISOString()})),assignments:assignments.map(a=>({...a,dueAt:a.dueAt?.toISOString()||null,createdAt:a.createdAt.toISOString()})),submissions:submissions.map(s=>({...s,submittedAt:s.submittedAt.toISOString(),reviewedAt:s.reviewedAt?.toISOString()||null,student:{...s.student,telegramUserId:s.student.telegramUserId?.toString()||null}})),announcements:announcements.map(a=>({...a,createdAt:a.createdAt.toISOString()})),orders:orders.map(o=>({...o,telegramUserId:o.telegramUserId?.toString()||null,createdAt:o.createdAt.toISOString(),paidAt:o.paidAt?.toISOString()||null})),stats:{students:studentCount,tickets,submissions:submissionCount,active:counts.find(x=>x.status==="active")?._count._all||0}});
 }catch(e){console.error("admin academy read",e);return NextResponse.json({ok:false,error:"Could not load academy data."},{status:503});}
}
export async function POST(req:NextRequest){
 if(!isAdminRequest(req))return NextResponse.json({ok:false,error:"Admin authorization failed."},{status:401});
 const b=await req.json().catch(()=>({})); const action=String(b.action||"");
 try{
  if(action==="create-session"){
   const title=String(b.title||"").trim(),startsAt=new Date(String(b.startsAt||""));
   if(!title||!Number.isFinite(startsAt.getTime()))return NextResponse.json({ok:false,error:"Title and valid date are required."},{status:400});
   const item=await prisma.session.create({data:{title:title.slice(0,140),titleRu:String(b.titleRu||title).slice(0,140),description:String(b.description||"").slice(0,3000),descriptionRu:String(b.descriptionRu||b.description||"").slice(0,3000),startsAt,durationMinutes:Math.max(15,Math.min(240,Number(b.durationMinutes)||60)),meetingUrl:String(b.meetingUrl||"").slice(0,500)||null}});
   return NextResponse.json({ok:true,item});
  }
  if(action==="create-assignment"){
   const title=String(b.title||"").trim(),description=String(b.description||"").trim();
   if(!title||!description)return NextResponse.json({ok:false,error:"Title and instructions are required."},{status:400});
   const item=await prisma.assignment.create({data:{title:title.slice(0,140),titleRu:String(b.titleRu||title).slice(0,140),description:description.slice(0,5000),descriptionRu:String(b.descriptionRu||description).slice(0,5000),dueAt:b.dueAt?new Date(String(b.dueAt)):null}});
   return NextResponse.json({ok:true,item});
  }
  if(action==="create-announcement"){
   const title=String(b.title||"").trim(),body=String(b.body||"").trim();
   if(!title||!body)return NextResponse.json({ok:false,error:"Title and message are required."},{status:400});
   const item=await prisma.announcement.create({data:{title:title.slice(0,140),titleRu:String(b.titleRu||title).slice(0,140),body:body.slice(0,5000),bodyRu:String(b.bodyRu||body).slice(0,5000),pinned:Boolean(b.pinned)}});
   let telegramSent=false;
   if(process.env.TELEGRAM_BOT_TOKEN&&process.env.TELEGRAM_CHAT_ID){
    try{
     const ruText="📢 "+item.titleRu+"\n\n"+item.bodyRu;
     const enText="📢 "+item.title+"\n\n"+item.body;
     const text=ruText===enText?ruText:ruText+"\n\n──────────\n\n"+enText;
     const response=await fetch("https://api.telegram.org/bot"+process.env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:process.env.TELEGRAM_CHAT_ID,text:text.slice(0,4000)})});
     const result=await response.json();telegramSent=Boolean(result.ok);
     if(!telegramSent)console.error("WHITE CODE announcement broadcast failed",result);
    }catch(error){console.error("WHITE CODE announcement broadcast error",error);}
   }
   return NextResponse.json({ok:true,item,telegramSent});
  }
  if(action==="review-submission"){
   const id=String(b.submissionId||""); if(!id)return NextResponse.json({ok:false},{status:400});
   const item=await prisma.submission.update({where:{id},data:{status:b.status==="needs-work"?"needs-work":"reviewed",feedback:String(b.feedback||"").slice(0,3000),reviewedAt:new Date()}});
   return NextResponse.json({ok:true,item});
  }
  if(action==="mark-attendance"){
   const sessionId=String(b.sessionId||""),studentId=String(b.studentId||""),status=b.status==="absent"?"absent":"present";
   if(!sessionId||!studentId)return NextResponse.json({ok:false},{status:400});
   const item=await prisma.attendance.upsert({where:{sessionId_studentId:{sessionId,studentId}},create:{sessionId,studentId,status},update:{status,markedAt:new Date()}});
   return NextResponse.json({ok:true,item});
  }
  if(action==="update-student"){
   const id=String(b.studentId||""),status=b.status==="blocked"?"blocked":"active";
   if(!id)return NextResponse.json({ok:false},{status:400});
   const item=await prisma.student.update({where:{id},data:{status}});
   return NextResponse.json({ok:true,item:{id:item.id,status:item.status}});
  }
  if(action==="session-status"){
   const id=String(b.sessionId||"");if(!id)return NextResponse.json({ok:false},{status:400});
   const item=await prisma.session.update({where:{id},data:{status:b.status==="cancelled"?"cancelled":"scheduled"}});
   return NextResponse.json({ok:true,item});
  }
  if(action==="toggle-assignment"){
   const id=String(b.assignmentId||"");if(!id)return NextResponse.json({ok:false},{status:400});
   const item=await prisma.assignment.update({where:{id},data:{published:Boolean(b.published)}});
   return NextResponse.json({ok:true,item});
  }
  if(action==="delete-announcement"){
   const id=String(b.announcementId||"");if(!id)return NextResponse.json({ok:false},{status:400});
   await prisma.announcement.delete({where:{id}});return NextResponse.json({ok:true});
  }
  return NextResponse.json({ok:false,error:"Unknown admin action."},{status:400});
 }catch(e){console.error("admin academy action",action,e);return NextResponse.json({ok:false,error:"Action failed. Check the entered data."},{status:400});}
}
