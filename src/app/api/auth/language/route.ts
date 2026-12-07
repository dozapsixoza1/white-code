import { NextRequest, NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const user = verifyTelegramInitData(String(body.initData || ""));
  const language = body.language === "ru" ? "ru" : body.language === "en" ? "en" : null;
  if (!user || !language) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    await prisma.telegramPreference.upsert({
      where: { telegramUserId: BigInt(user.id) },
      create: { telegramUserId: BigInt(user.id), language },
      update: { language }
    });
    return NextResponse.json({ ok: true, language });
  } catch (error) {
    console.error("WHITE CODE language preference error", error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
