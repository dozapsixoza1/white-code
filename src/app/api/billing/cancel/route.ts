import { NextRequest, NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const user = verifyTelegramInitData(String(body.initData || ""));
  if (!user) return NextResponse.json({ ok: false, error: "Open WHITE CODE inside Telegram." }, { status: 401 });
  const student = await prisma.student.findUnique({ where: { telegramUserId: BigInt(user.id) } });
  if (!student || student.subscriptionStatus !== "active" || !student.subscriptionPlan) {
    return NextResponse.json({ ok: false, error: "There is no active recurring subscription to cancel." }, { status: 409 });
  }
  const firstPayment = await prisma.order.findFirst({
    where: { telegramUserId: BigInt(user.id), plan: student.subscriptionPlan, status: "paid", paymentPayload: { not: null }, telegramPaymentChargeId: { not: null } },
    orderBy: { createdAt: "desc" },
    select: { telegramPaymentChargeId: true }
  });
  if (!firstPayment?.telegramPaymentChargeId) return NextResponse.json({ ok: false, error: "The original subscription payment could not be found. Contact academy support." }, { status: 409 });
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return NextResponse.json({ ok: false, error: "Telegram bot is not configured." }, { status: 503 });
  const response = await fetch("https://api.telegram.org/bot" + token + "/editUserStarSubscription", {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ user_id: user.id, telegram_payment_charge_id: firstPayment.telegramPaymentChargeId, is_canceled: true })
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.ok || result.result !== true) {
    console.error("WHITE CODE subscription cancellation failed", result);
    return NextResponse.json({ ok: false, error: result?.description || "Telegram could not cancel automatic renewal." }, { status: 502 });
  }
  await prisma.student.update({ where: { id: student.id }, data: { subscriptionStatus: "cancelled" } });
  return NextResponse.json({ ok: true, subscriptionEndsAt: student.subscriptionEndsAt?.toISOString() || null });
}
