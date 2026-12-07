import { NextRequest, NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const user = verifyTelegramInitData(String(body.initData || ""));
  if (!user) return NextResponse.json({ ok: false, error: "Open WHITE CODE from its Telegram bot to sign in." }, { status: 401 });

  try {
    const [student, preference] = await Promise.all([
      prisma.student.findUnique({ where: { telegramUserId: BigInt(user.id) } }),
      prisma.telegramPreference.findUnique({ where: { telegramUserId: BigInt(user.id) } })
    ]);
    return NextResponse.json({
      ok: true,
      language: preference?.language === "ru" ? "ru" : preference?.language === "en" ? "en" : null,
      telegramUser: { id: user.id, firstName: user.first_name || "", lastName: user.last_name || "", username: user.username || "", photoUrl: user.photo_url || "" },
      student: student ? {
        id: student.id,
        telegram_user_id: student.telegramUserId?.toString() ?? null,
        display_name: student.displayName,
        status: student.status,
        accessType: student.accessType,
        joinedAt: student.joinedAt?.toISOString() || null,
        inviteUrl: student.inviteUrl,
        subscriptionPlan: student.subscriptionPlan,
        subscriptionStatus: student.subscriptionStatus,
        subscriptionEndsAt: student.subscriptionEndsAt?.toISOString() || null,
        trialEndsAt: student.trialEndsAt?.toISOString() || null,
        graceEndsAt: student.graceEndsAt?.toISOString() || null,
        createdAt: student.createdAt.toISOString()
      } : null
    });
  } catch (error) {
    console.error("WHITE CODE auth database error", error);
    return NextResponse.json({ ok: false, error: "Database is not available yet." }, { status: 503 });
  }
}
