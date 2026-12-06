import { createHmac, timingSafeEqual } from "node:crypto";
export type TelegramUser = { id:number; first_name?:string; last_name?:string; username?:string; photo_url?:string };
export function verifyTelegramInitData(initData:string, botToken=process.env.TELEGRAM_BOT_TOKEN):TelegramUser|null {
 if(!botToken||!initData)return null;
 const params=new URLSearchParams(initData); const hash=params.get("hash"); const authDate=Number(params.get("auth_date"));
 if(!hash||!Number.isFinite(authDate)||Math.abs(Date.now()/1000-authDate)>86400)return null;
 params.delete("hash");
 const check=[...params.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+"="+v).join("\n");
 const secret=createHmac("sha256","WebAppData").update(botToken).digest();
 const expected=createHmac("sha256",secret).update(check).digest("hex");
 const a=Buffer.from(expected,"hex"), b=Buffer.from(hash,"hex");
 if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 try { const user=JSON.parse(params.get("user")||"null") as TelegramUser|null; return user&&Number.isSafeInteger(user.id)?user:null; } catch { return null; }
}