import { NextRequest, NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const user = verifyTelegramInitData(req.headers.get("x-telegram-init-data") || "");
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  try {
    const student = await prisma.student.findUnique({
      where: { telegramUserId: BigInt(user.id) },
      select: { id: true }
    });
    if (!student) return NextResponse.json({ ok: true, completed: [] });

    const progress = await prisma.lessonProgress.findMany({
      where: { studentId: student.id },
      select: { lessonId: true }
    });
    return NextResponse.json({ ok: true, completed: progress.map(item => item.lessonId) });
  } catch (error) {
    console.error("WHITE CODE progress read error", error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const user = verifyTelegramInitData(String(body.initData || ""));
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (typeof body.lessonId !== "string" || body.lessonId.length > 64) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    const student = await prisma.student.findUnique({
      where: { telegramUserId: BigInt(user.id) },
      select: { id: true, status: true }
    });
    if (!student || student.status !== "active") {
      return NextResponse.json({ ok: false, error: "Activate a ticket or pass first." }, { status: 403 });
    }

    await prisma.lessonProgress.upsert({
      where: { studentId_lessonId: { studentId: student.id, lessonId: body.lessonId } },
      create: { studentId: student.id, lessonId: body.lessonId },
      update: { completedAt: new Date() }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("WHITE CODE progress write error", error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
