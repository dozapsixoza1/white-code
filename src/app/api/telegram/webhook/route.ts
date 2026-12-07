import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const appUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!token || !appUrl) {
    return NextResponse.json({ ok: false, error: "Telegram bot is not configured." }, { status: 503 });
  }

  const update = await req.json().catch(() => null);
  const message = update?.message;
  const chatId = message?.chat?.id;
  if (!chatId || typeof message?.text !== "string") {
    return NextResponse.json({ ok: true });
  }

  const command = message.text.trim().split(/\s+/, 1)[0].split("@", 1)[0];
  let reply: string | null = null;
  let replyMarkup: object | undefined;

  if (command === "/start") {
    reply = "WHITE CODE — Fullstack Academy\n\nLearn at your own pace, complete practical tasks and track your progress.";
    replyMarkup = {
      inline_keyboard: [[{
        text: "OPEN WHITE CODE",
        web_app: { url: appUrl }
      }]]
    };
  } else if (command === "/help") {
    reply = "Use OPEN WHITE CODE to access your lessons, practice and profile.";
  }

  if (reply) {
    const response = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: reply, ...(replyMarkup ? { reply_markup: replyMarkup } : {}) })
    });
    if (!response.ok) {
      console.error("WHITE CODE Telegram reply failed", response.status);
      return NextResponse.json({ ok: false }, { status: 502 });
    }
  }

  return NextResponse.json({ ok: true });
}
