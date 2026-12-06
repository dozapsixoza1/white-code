import { NextResponse } from "next/server";
export async function GET(){
 const receiver=process.env.TON_RECEIVER_ADDRESS;
 if(!receiver)return NextResponse.json({ok:false,message:"TON payments are not configured yet."},{status:503});
 return NextResponse.json({ok:false,message:"Payment checkout is being configured. No payment has been requested or accepted."},{status:503});
}