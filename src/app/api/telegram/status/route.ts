import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const expected = process.env.ADMIN_API_KEY || "";
  const supplied = (req.headers.get("authorization") || "").replace(/^Bearer\\s+/i, "");
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return NextResponse.json({ ok: false, error: "Bot token is not configured." }, { status: 503 });

  const response = await fetch("https://api.telegram.org/bot" + token + "/getWebhookInfo", { cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) {
    return NextResponse.json({ ok: false, error: data?.description || "Could not read Telegram webhook status." }, { status: 502 });
  }

  const info = data.result || {};
  return NextResponse.json({
    ok: true,
    webhook: {
      url: info.url || "",
      pendingUpdateCount: info.pending_update_count ?? 0,
      lastErrorDate: info.last_error_date ?? null,
      lastErrorMessage: info.last_error_message ?? null,
      maxConnections: info.max_connections ?? null,
      allowedUpdates: info.allowed_updates ?? []
    }
  });
}
