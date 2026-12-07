import { NextRequest, NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const user = verifyTelegramInitData(String(body.initData || ""));
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const [student, orders] = await Promise.all([
    prisma.student.findUnique({ where: { telegramUserId: BigInt(user.id) }, select: { subscriptionPlan: true, subscriptionStatus: true, subscriptionEndsAt: true, trialEndsAt: true, graceEndsAt: true, status: true, accessType: true } }),
    prisma.order.findMany({ where: { telegramUserId: BigInt(user.id) }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, plan: true, amountStars: true, currency: true, status: true, createdAt: true, paidAt: true } })
  ]);
  return NextResponse.json({
    ok: true,
    subscription: student ? { ...student, subscriptionEndsAt: student.subscriptionEndsAt?.toISOString() || null, trialEndsAt: student.trialEndsAt?.toISOString() || null, graceEndsAt: student.graceEndsAt?.toISOString() || null } : null,
    orders: orders.map(o => ({ ...o, createdAt: o.createdAt.toISOString(), paidAt: o.paidAt?.toISOString() || null }))
  });
}
