import { NextRequest, NextResponse } from "next/server";
import { verifyTelegramInitData } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const user = verifyTelegramInitData(req.headers.get("x-telegram-init-data") || "");
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const language = req.headers.get("x-white-code-language") === "ru" ? "ru" : "en";

  try {
    const student = await prisma.student.findUnique({
      where: { telegramUserId: BigInt(user.id) },
      select: { id: true, status: true }
    });
    const hasAccess = student?.status === "active";
    const lessons = await prisma.lesson.findMany({
      where: { published: true, ...(hasAccess ? {} : { isFree: true }) },
      orderBy: { position: "asc" },
      select: {
        id: true, moduleSlug: true, title: true, titleRu: true,
        description: true, descriptionRu: true, content: true, contentRu: true,
        position: true, durationMinutes: true, isFree: true
      }
    });
    return NextResponse.json({
      ok: true,
      lessons: lessons.map(lesson => ({
        id: lesson.id,
        module_slug: lesson.moduleSlug,
        title: language === "ru" && lesson.titleRu ? lesson.titleRu : lesson.title,
        description: language === "ru" && lesson.descriptionRu ? lesson.descriptionRu : lesson.description,
        content: language === "ru" && lesson.contentRu ? lesson.contentRu : lesson.content,
        position: lesson.position,
        duration_minutes: lesson.durationMinutes,
        is_free: lesson.isFree
      })),
      hasAccess
    });
  } catch (error) {
    console.error("WHITE CODE lessons database error", error);
    return NextResponse.json({ ok: false, error: "Lessons are not available yet." }, { status: 503 });
  }
}
