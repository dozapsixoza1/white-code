import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const messages = {
  en: {
    choose: "Welcome to WHITE CODE! Choose your language to continue.",
    welcome: "WHITE CODE — Fullstack Academy\n\nLearn at your own pace, complete practical tasks and track your progress.",
    open: "OPEN WHITE CODE",
    help: "Use OPEN WHITE CODE to view live classes, assignments, announcements and your profile.",
    language: "Language updated."
  },
  ru: {
    choose: "Добро пожаловать в WHITE CODE! Выберите язык, чтобы продолжить.",
    welcome: "WHITE CODE — Академия Fullstack\n\nИзучайте программирование в своём темпе, выполняйте практические задания и отслеживайте прогресс.",
    open: "ОТКРЫТЬ WHITE CODE",
    help: "Нажмите «ОТКРЫТЬ WHITE CODE», чтобы открыть расписание, задания, объявления и профиль.",
    language: "Язык изменён."
  }
} as const;

function languageKeyboard() {
  return { inline_keyboard: [[
    { text: "🇷🇺 Русский", callback_data: "language:ru" },
    { text: "🇬🇧 English", callback_data: "language:en" }
  ]] };
}

function appKeyboard(appUrl: string, language: "ru" | "en") {
  return { inline_keyboard: [[{ text: messages[language].open, web_app: { url: appUrl } }], [
    { text: language === "ru" ? "🌐 Сменить язык" : "🌐 Change language", callback_data: "language:change" }
  ]] };
}

export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) return NextResponse.json({ ok: false }, { status: 401 });
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const appUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!token || !appUrl) return NextResponse.json({ ok: false, error: "Telegram bot is not configured." }, { status: 503 });

  const update = await req.json().catch(() => null);
  const api = "https://api.telegram.org/bot" + token + "/";
  const memberUpdate = update?.chat_member;
  if(memberUpdate?.new_chat_member?.user?.id){
    const member=memberUpdate.new_chat_member;
    const isMember=["member","administrator","creator"].includes(String(member.status)) || (member.status==="restricted" && member.is_member===true);
    try{
      await prisma.student.updateMany({where:{telegramUserId:BigInt(member.user.id)},data:{joinedAt:isMember?new Date():null}});
    }catch(error){console.error("WHITE CODE group membership sync failed",error);}
    return NextResponse.json({ok:true});
  }
  const callback = update?.callback_query;
  const message = update?.message;
  const chatId = callback?.message?.chat?.id ?? message?.chat?.id;
  const telegramUserId = callback?.from?.id ?? message?.from?.id;

  if (callback && chatId && telegramUserId) {
    const data = String(callback.data || "");
    if (data === "language:change") {
      await fetch(api + "answerCallbackQuery", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ callback_query_id: callback.id }) });
      await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: "Choose your language / Выберите язык:", reply_markup: languageKeyboard() }) });
      return NextResponse.json({ ok: true });
    }
    if (data === "language:ru" || data === "language:en") {
      const lang = data.endsWith("ru") ? "ru" : "en";
      try {
        await prisma.telegramPreference.upsert({
          where: { telegramUserId: BigInt(telegramUserId) },
          create: { telegramUserId: BigInt(telegramUserId), language: lang },
          update: { language: lang }
        });
      } catch (error) {
        console.error("WHITE CODE bot language save failed", error);
        return NextResponse.json({ ok: false }, { status: 503 });
      }
      await fetch(api + "answerCallbackQuery", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ callback_query_id: callback.id, text: messages[lang].language }) });
      await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: messages[lang].welcome, reply_markup: appKeyboard(appUrl, lang) }) });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ ok: true });
  }

  if (!chatId || !telegramUserId || typeof message?.text !== "string") return NextResponse.json({ ok: true });
  const command = message.text.trim().split(/\s+/, 1)[0].split("@", 1)[0];
  if (command === "/start") {
    const preference = await prisma.telegramPreference.findUnique({ where: { telegramUserId: BigInt(telegramUserId) } }).catch(() => null);
    const lang = preference?.language === "ru" ? "ru" : preference?.language === "en" ? "en" : null;
    const body = lang
      ? { chat_id: chatId, text: messages[lang].welcome, reply_markup: appKeyboard(appUrl, lang) }
      : { chat_id: chatId, text: "Choose language / Выберите язык:", reply_markup: languageKeyboard() };
    const response = await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!response.ok) return NextResponse.json({ ok: false }, { status: 502 });
  } else if (command === "/help") {
    const preference = await prisma.telegramPreference.findUnique({ where: { telegramUserId: BigInt(telegramUserId) } }).catch(() => null);
    const lang = preference?.language === "ru" ? "ru" : "en";
    await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: messages[lang].help, reply_markup: appKeyboard(appUrl, lang) }) });
  }
  return NextResponse.json({ ok: true });
}
