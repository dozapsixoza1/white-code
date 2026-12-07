import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { verifyTelegramInitData } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
const PERIOD = 30 * 24 * 60 * 60;
const plans = {
  basic: { env: "WHITE_CODE_BASIC_STARS", title: "WHITE CODE BASIC", description: "Monthly access to live classes, assignments and the private academy group." },
  pro: { env: "WHITE_CODE_PRO_STARS", title: "WHITE CODE PRO", description: "BASIC benefits plus priority assignment reviews and expanded feedback." },
  premium: { env: "WHITE_CODE_PREMIUM_STARS", title: "WHITE CODE PREMIUM", description: "PRO benefits plus individual reviews and personal feedback." }
} as const;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const ru = body.language === "ru";
  const fail = (en: string, rus: string, status: number) => NextResponse.json({ ok: false, error: ru ? rus : en }, { status });
  const user = verifyTelegramInitData(String(body.initData || ""));
  if (!user) return fail("Open WHITE CODE inside Telegram and try again.", "Открой WHITE CODE через Telegram и попробуй ещё раз.", 401);
  const key = String(body.plan || "").toLowerCase() as keyof typeof plans;
  if (!Object.prototype.hasOwnProperty.call(plans, key)) return fail("Unknown subscription plan.", "Неизвестный тариф. Обнови приложение и попробуй снова.", 400);
  const config = plans[key];
  const amount = Number(process.env[config.env]);
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 10000) {
    return fail("This plan is not available for checkout yet. The academy owner must configure its Telegram Stars price.", "Покупка этого тарифа пока не настроена. Администратору нужно указать его стоимость в Telegram Stars.", 503);
  }
  const student = await prisma.student.findUnique({ where: { telegramUserId: BigInt(user.id) }, select: { id: true, subscriptionEndsAt: true } });
  if (!student) return fail("Activate your academy ticket before purchasing a subscription.", "Сначала активируй билет WHITE CODE, затем сможешь купить подписку.", 403);
  if (student.subscriptionEndsAt && student.subscriptionEndsAt > new Date()) return fail("You already have paid access. Cancel auto-renewal or wait until the current period ends before choosing another plan.", "У тебя уже есть оплаченный доступ. Отключи автопродление или дождись окончания периода перед сменой тарифа.", 409);

  const payload = "wc_" + randomUUID().replace(/-/g, "");
  const order = await prisma.order.create({
    data: {
      code: "WC-" + randomUUID().toUpperCase(),
      amountUsd: "0.00",
      telegramUserId: BigInt(user.id),
      status: "creating",
      plan: key,
      amountStars: amount,
      currency: "XTR",
      paymentPayload: payload,
      subscriptionPeriod: PERIOD
    }
  });
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) throw new Error("Telegram bot token is missing.");
    const response = await fetch("https://api.telegram.org/bot" + token + "/createInvoiceLink", {
      method: "POST",
      headers: { "content-type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        title: config.title,
        description: config.description,
        payload,
        currency: "XTR",
        prices: [{ label: config.title, amount }],
        subscription_period: PERIOD
      })
    });
    const result = await response.json();
    if (!response.ok || !result.ok || typeof result.result !== "string") {
      throw new Error(result.description || "Telegram could not create the invoice.");
    }
    await prisma.order.update({ where: { id: order.id }, data: { status: "pending", invoiceUrl: result.result } });
    return NextResponse.json({ ok: true, invoiceUrl: result.result, plan: key, amountStars: amount });
  } catch (error) {
    await prisma.order.update({ where: { id: order.id }, data: { status: "failed" } }).catch(() => {});
    console.error("WHITE CODE invoice creation failed", error);
    return fail("Could not create a Telegram Stars invoice. Please try again later.", "Не удалось создать счёт Telegram Stars. Попробуй позже. Если ошибка повторится, сообщи администратору.", 502);
  }
}
