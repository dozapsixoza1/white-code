import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function authorized(req: NextRequest) {
  const expected = process.env.ADMIN_API_KEY || "";
  const supplied = (req.headers.get("authorization") || "").replace(/^Bearer\\s+/i, "");
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected), b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const tickets = await prisma.ticket.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, codeHint: true, redeemedAt: true, createdAt: true, redeemedById: true }
    });
    return NextResponse.json({
      ok: true,
      tickets: tickets.map(ticket => ({
        id: ticket.id,
        code_hint: ticket.codeHint,
        redeemed_at: ticket.redeemedAt?.toISOString() ?? null,
        created_at: ticket.createdAt.toISOString(),
        redeemed_by: ticket.redeemedById
      }))
    });
  } catch (error) {
    console.error("WHITE CODE admin tickets read error", error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ ok: false }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const count = Math.max(1, Math.min(100, Number(body.count) || 1));

  try {
    const tickets = Array.from({ length: count }, () => {
      const code = "WC-" + randomBytes(3).toString("hex").toUpperCase() + "-" + randomBytes(4).toString("hex").toUpperCase();
      return {
        code,
        codeHash: createHash("sha256").update(code).digest("hex"),
        codeHint: code.slice(-4)
      };
    });
    await prisma.ticket.createMany({
      data: tickets.map(({ codeHash, codeHint }) => ({ codeHash, codeHint, kind: "free" }))
    });
    return NextResponse.json({ ok: true, codes: tickets.map(ticket => ticket.code) });
  } catch (error) {
    console.error("WHITE CODE ticket creation error", error);
    return NextResponse.json({ ok: false, error: "Could not create tickets." }, { status: 503 });
  }
}
