import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
export async function POST(req:Request){
 try{
  const {code}=await req.json();
  if(typeof code!=="string"||code.trim().length<8)return NextResponse.json({ok:false,message:"Enter a valid invitation code."},{status:400});
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return NextResponse.json({ok:false,message:"Ticket service is not configured yet."},{status:503});
  const db=createClient(url,key);
  const {data,error}=await db.rpc("redeem_ticket",{p_code:code.trim().toUpperCase()});
  if(error){console.error(error);return NextResponse.json({ok:false,message:"Ticket could not be validated. Check the code or contact support."},{status:400});}
  if(!data?.ok)return NextResponse.json({ok:false,message:data?.message||"This ticket is invalid or has already been used."},{status:400});
  return NextResponse.json({ok:true,message:"Ticket accepted. Welcome to WHITE CODE.",inviteUrl:data.invite_url});
 }catch{return NextResponse.json({ok:false,message:"Invalid request."},{status:400});}
}