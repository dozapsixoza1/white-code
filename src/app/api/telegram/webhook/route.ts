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
  const publicAppUrl = appUrl.endsWith("/") ? appUrl.slice(0, -1) : appUrl;

  // Telegram requires pre-checkout queries to be answered within 10 seconds.
  const preCheckout = update?.pre_checkout_query;
  if (preCheckout) {
    const payerId = BigInt(preCheckout.from.id);
    const payload = String(preCheckout.invoice_payload || "");
    const order = payload ? await prisma.order.findFirst({ where: { paymentPayload: payload } }) : null;
    const valid = !!order && order.status === "pending" && order.telegramUserId === payerId &&
      order.currency === "XTR" && String(preCheckout.currency) === "XTR" &&
      Number(preCheckout.total_amount) === order.amountStars;
    await fetch(api + "answerPreCheckoutQuery", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        pre_checkout_query_id: preCheckout.id,
        ok: valid,
        ...(!valid ? { error_message: "This invoice is no longer valid. Please create a new order in WHITE CODE." } : {})
      })
    });
    return NextResponse.json({ ok: true });
  }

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

  const LEGAL_VERSION = "2026-12-07-v1";
  const legalDocs = [
    { text: "📄 Пользовательское соглашение", url: "https://telegra.ph/Polzovatelskoe-soglashenie-WhiteCode-12-07" },
    { text: "📑 Публичная оферта", url: "https://telegra.ph/Publichnaya-oferta-WhiteCode-12-07" },
    { text: "🔒 Политика конфиденциальности", url: "https://telegra.ph/Politika-konfidencialnosti-WhiteCode-12-07" }
  ];
  const checkChannelMembership = async (userId: number | string) => {
    try {
      const response = await fetch(api + "getChatMember", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: "@whitecode01", user_id: userId })
      });
      const result = await response.json();
      if (!result?.ok) return false;
      const status = String(result.result?.status || "");
      return ["member", "administrator", "creator"].includes(status) ||
        (status === "restricted" && result.result?.is_member === true);
    } catch { return false; }
  };
  const sendSubscribePrompt = async (target: string | number) => {
    await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
      chat_id: target,
      text: "Добро пожаловать в WHITE CODE!\n\nДля продолжения подпишитесь на официальный канал школы, затем нажмите «Готово».",
      reply_markup: { inline_keyboard: [
        [{ text: "📢 Подписаться на WHITE CODE", url: "https://t.me/whitecode01" }],
        [{ text: "✅ Готово", callback_data: "gate:check" }]
      ] }
    }) });
  };
  const sendLegalPrompt = async (target: string | number) => {
    await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
      chat_id: target,
      text: "Подписка подтверждена.\n\nПеред использованием WHITE CODE ознакомьтесь со всеми тремя документами ниже. Нажатие кнопки подтверждает, что вы прочитали документы и принимаете их условия.",
      reply_markup: { inline_keyboard: [
        [{ text: legalDocs[0].text, url: legalDocs[0].url }],
        [{ text: legalDocs[1].text, url: legalDocs[1].url }],
        [{ text: legalDocs[2].text, url: legalDocs[2].url }],
        [{ text: "Прочитал(а), согласен(на)", callback_data: "gate:accept" }]
      ] }
    }) });
  };
  const sendAcademyWelcome = async (target: string | number, lang: "ru" | "en") => {
    await fetch(api + "sendPhoto", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
      chat_id: target, photo: publicAppUrl + "/api/telegram/banner?name=start",
      caption: messages[lang].welcome, reply_markup: appKeyboard(appUrl, lang)
    }) });
  };

  // Telegram Stars payment confirmation is the only source of truth for paid access.
  const payment = message?.successful_payment;
  if (payment && message?.from?.id) {
    const payerId = BigInt(message.from.id);
    const payload = String(payment.invoice_payload || "");
    const chargeId = String(payment.telegram_payment_charge_id || "");
    const order = payload ? await prisma.order.findFirst({ where: { paymentPayload: payload } }) : null;
    if (!order || order.telegramUserId !== payerId || order.currency !== "XTR" || String(payment.currency) !== "XTR" ||
        Number(payment.total_amount) !== order.amountStars || !chargeId || !["pending", "paid"].includes(order.status)) {
      console.error("WHITE CODE rejected unverified Stars payment", { payerId: payerId.toString(), payload, currency: payment.currency, amount: payment.total_amount });
      await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: message.chat.id, text: "Payment could not be matched to an academy order. Please contact WHITE CODE support." }) });
      return NextResponse.json({ ok: true });
    }
    const duplicate = await prisma.order.findFirst({ where: { telegramPaymentChargeId: chargeId }, select: { id: true } });
    if (duplicate) return NextResponse.json({ ok: true });
    const plan = order.plan || "basic";
    const period = order.subscriptionPeriod || 2592000;
    const existingStudent = await prisma.student.findUnique({ where: { telegramUserId: payerId } });
    if (!existingStudent) {
      await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: message.chat.id, text: "Payment received, but your academy profile was not found. Contact WHITE CODE support with your Telegram ID: " + payerId.toString() }) });
      return NextResponse.json({ ok: true });
    }
    const paidUntil = Number(payment.subscription_expiration_date) > 0
      ? new Date(Number(payment.subscription_expiration_date) * 1000)
      : new Date(Math.max(Date.now(), existingStudent.subscriptionEndsAt?.getTime() || 0) + period * 1000);
    await prisma.$transaction(async tx => {
      if (order.status === "pending") {
        await tx.order.update({ where: { id: order.id }, data: { status: "paid", paidAt: new Date(), telegramPaymentChargeId: chargeId } });
      } else {
        await tx.order.create({ data: {
          code: "WC-RENEW-" + chargeId.slice(0, 24),
          amountUsd: "0.00",
          telegramUserId: payerId,
          status: "paid",
          plan,
          amountStars: Number(payment.total_amount),
          currency: "XTR",
          telegramPaymentChargeId: chargeId,
          subscriptionPeriod: period,
          paidAt: new Date()
        } });
      }
      await tx.student.update({ where: { id: existingStudent.id }, data: {
        status: "active",
        accessType: plan,
        subscriptionPlan: plan,
        subscriptionStatus: "active",
        subscriptionEndsAt: paidUntil,
        graceEndsAt: new Date(paidUntil.getTime() + 12 * 60 * 60 * 1000),
        trialReminderSentAt: null,
        subscriptionReminderSentAt: null
      } });
    });
    let inviteUrl: string | null = null;
    if (process.env.TELEGRAM_CHAT_ID) {
      await fetch(api + "unbanChatMember", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, user_id: message.from.id, only_if_banned: true }) }).catch(() => null);
      const inviteResponse = await fetch(api + "createChatInviteLink", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, member_limit: 1, name: "WHITE CODE paid " + message.from.id }) }).catch(() => null);
      const inviteData = inviteResponse ? await inviteResponse.json().catch(() => null) : null;
      if (inviteData?.ok) {
        inviteUrl = inviteData.result.invite_link;
        await prisma.student.update({ where: { id: existingStudent.id }, data: { inviteUrl } });
      }
    }
    const planLabel = plan.toUpperCase();
    const confirmation = "WHITE CODE: payment confirmed. Your " + planLabel + " subscription is active until " + paidUntil.toLocaleString("en-GB", { timeZone: "Asia/Yerevan" }) + "." + (inviteUrl ? "\\nJoin your private academy group: " + inviteUrl : "");
    await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: message.chat.id, text: confirmation, disable_web_page_preview: true }) }).catch(() => null);
    return NextResponse.json({ ok: true });
  }

  if (callback && chatId && telegramUserId) {
    const data = String(callback.data || "");
    if (data === "gate:check") {
      const subscribed = await checkChannelMembership(telegramUserId);
      await fetch(api + "answerCallbackQuery", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        callback_query_id: callback.id,
        text: subscribed ? "Подписка подтверждена." : "Подписка не найдена. Сначала подпишитесь на канал.",
        show_alert: !subscribed
      }) });
      if (subscribed) await sendLegalPrompt(chatId); else await sendSubscribePrompt(chatId);
      return NextResponse.json({ ok: true });
    }
    if (data === "gate:accept") {
      const subscribed = await checkChannelMembership(telegramUserId);
      if (!subscribed) {
        await fetch(api + "answerCallbackQuery", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ callback_query_id: callback.id, text: "Сначала подпишитесь на канал.", show_alert: true }) });
        await sendSubscribePrompt(chatId);
        return NextResponse.json({ ok: true });
      }
      await prisma.legalAcceptance.upsert({
        where: { telegramUserId: BigInt(telegramUserId) },
        create: { telegramUserId: BigInt(telegramUserId), docsVersion: LEGAL_VERSION },
        update: { docsVersion: LEGAL_VERSION, acceptedAt: new Date() }
      });
      await fetch(api + "answerCallbackQuery", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ callback_query_id: callback.id, text: "Согласие сохранено." }) });
      const pref = await prisma.telegramPreference.findUnique({ where: { telegramUserId: BigInt(telegramUserId) } }).catch(() => null);
      await sendAcademyWelcome(chatId, pref?.language === "en" ? "en" : "ru");
      return NextResponse.json({ ok: true });
    }
    const acceptance = await prisma.legalAcceptance.findUnique({ where: { telegramUserId: BigInt(telegramUserId) } }).catch(() => null);
    const isSubscribed = await checkChannelMembership(telegramUserId);
    if (!isSubscribed) {
      await sendSubscribePrompt(chatId);
      return NextResponse.json({ ok: true });
    }
    if (!acceptance || acceptance.docsVersion !== LEGAL_VERSION) {
      await sendLegalPrompt(chatId);
      return NextResponse.json({ ok: true });
    }
    if (data === "language:change") {
      await fetch(api + "answerCallbackQuery", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ callback_query_id: callback.id }) });
      await fetch(api + "sendPhoto", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chatId, photo: publicAppUrl+"/api/telegram/banner?name=start", caption: "Choose your language / Выберите язык:", reply_markup: languageKeyboard() }) });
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
      await fetch(api + "sendPhoto", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chatId, photo: publicAppUrl+"/api/telegram/banner?name=start", caption: messages[lang].welcome, reply_markup: appKeyboard(appUrl, lang) }) });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ ok: true });
  }

  if (!chatId || !telegramUserId || typeof message?.text !== "string") return NextResponse.json({ ok: true });
  const command = message.text.trim().split(/\s+/, 1)[0].split("@", 1)[0];
  const adminIds=(process.env.ADMIN_TELEGRAM_IDS||"").split(",").map((x)=>x.trim()).filter(Boolean);
  const isAdmin=adminIds.includes(String(telegramUserId));
  const args=message.text.trim().split(/\s+/);
  const sendPhoto=async(target:string|number,path:string,caption:string,reply_markup?:any)=>{
    const response=await fetch(api+"sendPhoto",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:target,photo:publicAppUrl+path,caption,reply_markup})});
    return response.ok;
  };

  if (command !== "/start") {
    const acceptance = await prisma.legalAcceptance.findUnique({ where: { telegramUserId: BigInt(telegramUserId) } }).catch(() => null);
    const subscribed = await checkChannelMembership(telegramUserId);
    if (!subscribed) {
      await sendSubscribePrompt(chatId);
      return NextResponse.json({ ok: true });
    }
    if (!acceptance || acceptance.docsVersion !== LEGAL_VERSION) {
      await sendLegalPrompt(chatId);
      return NextResponse.json({ ok: true });
    }
  }
  const sendText=async(target:string|number,text:string)=>{
    const response=await fetch(api+"sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:target,text,disable_web_page_preview:true})});
    return response.ok;
  };

  if(command==="/paysupport"){
    const support=process.env.WHITE_CODE_SUPPORT_USERNAME;
    const text=support
      ? "WHITE CODE payment support: https://t.me/"+support.replace(/^@/,"")+"\\nInclude your Telegram ID and the order date. Never send passwords or payment codes."
      : "WHITE CODE payment support: contact the academy administrator through the official academy chat. Include your Telegram ID and order date. Never send passwords or payment codes.";
    await sendPhoto(chatId,"/api/telegram/banner?name=support",text,appKeyboard(appUrl,"en"));
    return NextResponse.json({ok:true});
  }
  if(command==="/whoami"){
    await sendText(chatId,"Your Telegram ID: "+telegramUserId);
    return NextResponse.json({ok:true});
  }
  if(command==="/status"){
    const student=await prisma.student.findUnique({where:{telegramUserId:BigInt(telegramUserId)}});
    if(!student){await sendPhoto(chatId,"/api/telegram/banner?name=status","WHITE CODE: student profile not found. Open the Mini App and activate your ticket.",appKeyboard(appUrl,"en"));return NextResponse.json({ok:true});}
    const until=student.subscriptionEndsAt||student.graceEndsAt||student.trialEndsAt;
    await sendPhoto(chatId,"/api/telegram/banner?name=status","WHITE CODE status: "+student.status+"\nAccess: "+student.accessType+"\nPlan: "+(student.subscriptionPlan||"trial")+(until?"\nAccess until: "+until.toLocaleString("en-GB",{timeZone:"Asia/Yerevan"}):""),appKeyboard(appUrl,"en"));
    return NextResponse.json({ok:true});
  }
  if(command==="/help"){
    const base="WHITE CODE commands:\n/start — open the academy\n/status — your access status\n/help — this help";
    const adminHelp="\n\nAdmin commands:\n/broadcast text — post to the learning group\n/notify TELEGRAM_ID text — send a private message\n/stats — academy statistics\n/schedule — next live classes";
    await sendPhoto(chatId,"/api/telegram/banner?name=help",base+(isAdmin?adminHelp:""),appKeyboard(appUrl,"en"));
    return NextResponse.json({ok:true});
  }
  if(command==="/broadcast"||command==="/announce"){
    if(!isAdmin){await sendText(chatId,"This command is available to academy administrators only.");return NextResponse.json({ok:true});}
    const text=message.text.trim().replace(/^\/\w+(?:@\w+)?\s*/,"").trim();
    if(!text||!process.env.TELEGRAM_CHAT_ID){await sendText(chatId,"Usage: /broadcast Your announcement");return NextResponse.json({ok:true});}
    const sent=await sendText(process.env.TELEGRAM_CHAT_ID,"📢 WHITE CODE\n\n"+text);
    await sendText(chatId,sent?"Announcement sent to the learning group.":"Telegram could not send the announcement.");
    return NextResponse.json({ok:true});
  }
  if(command==="/notify"){
    if(!isAdmin){await sendText(chatId,"This command is available to academy administrators only.");return NextResponse.json({ok:true});}
    const target=args[1],text=message.text.trim().split(/\s+/).slice(2).join(" ");
    if(!target||!/^\d{5,20}$/.test(target)||!text){await sendText(chatId,"Usage: /notify TELEGRAM_ID Message text");return NextResponse.json({ok:true});}
    const sent=await sendText(target,"WHITE CODE\n\n"+text);
    await sendText(chatId,sent?"Private notification sent.":"Could not send a private message. The user may not have opened the bot.");
    return NextResponse.json({ok:true});
  }
  if(command==="/stats"){
    if(!isAdmin){await sendText(chatId,"This command is available to academy administrators only.");return NextResponse.json({ok:true});}
    const [students,active,blocked,trials,submissions,notifications]=await Promise.all([
      prisma.student.count(),prisma.student.count({where:{status:"active"}}),prisma.student.count({where:{status:"blocked"}}),prisma.student.count({where:{subscriptionStatus:"trial"}}),prisma.submission.count({where:{status:"submitted"}}),prisma.botNotification.count({where:{status:"failed"}})
    ]);
    await sendText(chatId,"WHITE CODE statistics\nStudents: "+students+"\nActive: "+active+"\nBlocked: "+blocked+"\nTrial: "+trials+"\nWork awaiting review: "+submissions+"\nFailed notifications: "+notifications);
    return NextResponse.json({ok:true});
  }
  if(command==="/schedule"){
    const next=await prisma.session.findMany({where:{status:"scheduled",startsAt:{gte:new Date()}},orderBy:{startsAt:"asc"},take:5});
    const text=next.length?next.map((s,i)=>(i+1)+". "+s.title+" — "+s.startsAt.toLocaleString("en-GB",{timeZone:"Asia/Yerevan"})).join("\n"):"No upcoming classes have been published.";
    await sendText(chatId,"WHITE CODE — upcoming live classes\n"+text);
    return NextResponse.json({ok:true});
  }
  if (command === "/start") {
    const acceptance = await prisma.legalAcceptance.findUnique({ where: { telegramUserId: BigInt(telegramUserId) } }).catch(() => null);
    const subscribed = await checkChannelMembership(telegramUserId);
    if (!subscribed) {
      await sendSubscribePrompt(chatId);
      return NextResponse.json({ ok: true });
    }
    if (!acceptance || acceptance.docsVersion !== LEGAL_VERSION) {
      await sendLegalPrompt(chatId);
      return NextResponse.json({ ok: true });
    }
    const preference = await prisma.telegramPreference.findUnique({ where: { telegramUserId: BigInt(telegramUserId) } }).catch(() => null);
    await sendAcademyWelcome(chatId, preference?.language === "en" ? "en" : "ru");
    return NextResponse.json({ ok: true });
  }

else if (command === "/help") {
    const preference = await prisma.telegramPreference.findUnique({ where: { telegramUserId: BigInt(telegramUserId) } }).catch(() => null);
    const lang = preference?.language === "ru" ? "ru" : "en";
    await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: messages[lang].help, reply_markup: appKeyboard(appUrl, lang) }) });
  }
  return NextResponse.json({ ok: true });
}
