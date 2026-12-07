import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { verifyTelegramInitData } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const user = verifyTelegramInitData(String(body.initData || ""));
  const ru = body.language === "ru";
  const msg = (en: string, ruText: string) => ru ? ruText : en;
  if (!user) return NextResponse.json({ ok: false, message: msg("Open WHITE CODE from its Telegram bot to sign in.", "Открой WHITE CODE через Telegram-бота, чтобы войти.") }, { status: 401 });

  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (code.length < 8 || code.length > 64) {
    return NextResponse.json({ ok: false, message: msg("Enter a valid ticket code.", "Введи корректный код билета.") }, { status: 400 });
  }

  try {
    const displayName = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "WHITE CODE student";
    const codeHash = createHash("sha256").update(code).digest("hex");

    const studentId = await prisma.$transaction(async (tx) => {
      const existingStudent = await tx.student.findUnique({ where: { telegramUserId: BigInt(user.id) }, select: { id: true } });
      if (existingStudent) throw new Error("TELEGRAM_ACCOUNT_ALREADY_ENROLLED");
      const ticket = await tx.ticket.findUnique({ where: { codeHash } });
      if (!ticket || ticket.redeemedAt) throw new Error("TICKET_INVALID_OR_USED");

      const student = await tx.student.create({
        data: { telegramUserId: BigInt(user.id), displayName: displayName.slice(0, 120), status: "active", accessType: "trial", trialStartedAt: new Date(), trialEndsAt: new Date(Date.now() + 72 * 60 * 60 * 1000), graceEndsAt: new Date(Date.now() + 84 * 60 * 60 * 1000), subscriptionStatus: "trial" }
      });
      const updated = await tx.ticket.updateMany({
        where: { id: ticket.id, redeemedAt: null },
        data: { redeemedById: student.id, redeemedAt: new Date() }
      });
      if (updated.count !== 1) throw new Error("TICKET_INVALID_OR_USED");
      return student.id;
    });

    let inviteUrl: string | null = null;
    if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
      const res = await fetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/createChatInviteLink", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, member_limit: 1, name: "WHITE CODE " + user.id })
      });
      const payload = await res.json();
      if (payload.ok) { inviteUrl = payload.result.invite_link; await prisma.student.update({ where: { id: studentId }, data: { inviteUrl } }); }
      else console.error("Telegram invite creation failed", payload);
    }

    return NextResponse.json({
      ok: true,
      message: msg("Ticket activated. Your academy access is ready.", "Билет активирован. Доступ к академии открыт."),
      inviteUrl,
      invitePending: !inviteUrl
    });
  } catch (error) {
    if (error instanceof Error && error.message === "TELEGRAM_ACCOUNT_ALREADY_ENROLLED") {
      return NextResponse.json({ ok: false, message: msg("This Telegram account already has academy access.", "У этого аккаунта Telegram уже есть доступ к академии.") }, { status: 409 });
    }
    if (error instanceof Error && error.message === "TICKET_INVALID_OR_USED") {
      return NextResponse.json({ ok: false, message: msg("Invalid or already redeemed ticket.", "Недействительный или уже использованный билет.") }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ ok: false, message: msg("This Telegram account already has academy access.", "У этого аккаунта Telegram уже есть доступ к академии.") }, { status: 409 });
    }
    console.error("WHITE CODE ticket redemption error", error);
    return NextResponse.json({ ok: false, message: msg("Ticket service is temporarily unavailable.", "Сервис билетов временно недоступен.") }, { status: 503 });
  }
}
