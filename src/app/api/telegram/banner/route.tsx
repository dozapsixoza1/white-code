import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";
export const contentType = "image/png";
export const size = { width: 1200, height: 360 };

const banners: Record<string, { title: string; subtitle: string; mark: string }> = {
  start: { title: "BUILD IT. LIVE IT.", subtitle: "Практика, живые занятия и рост в разработке.", mark: "W" },
  help: { title: "YOUR ACADEMY.", subtitle: "Команды и быстрый доступ к WHITE CODE.", mark: "?" },
  schedule: { title: "LIVE SESSIONS", subtitle: "Расписание занятий и голосовые встречи.", mark: "◷" },
  status: { title: "YOUR PROGRESS.", subtitle: "Статус доступа и информация об аккаунте.", mark: "◉" },
  profile: { title: "YOUR WORKSPACE.", subtitle: "Профиль, доступ и настройки аккаунта.", mark: "◉" },
  plans: { title: "CHOOSE YOUR LEVEL.", subtitle: "Тарифы и управление подпиской.", mark: "◇" },
  support: { title: "WE ARE HERE.", subtitle: "Поддержка WHITE CODE.", mark: "✦" },
};

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("name") || "start";
  const item = banners[key] || banners.start;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: "linear-gradient(125deg,#080a0f,#1b2330 58%,#090b10)", color: "white", fontFamily: "Arial", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, display: "flex", opacity: 0.16, backgroundImage: "linear-gradient(#aab8ca 1px,transparent 1px),linear-gradient(90deg,#aab8ca 1px,transparent 1px)", backgroundSize: "42px 42px" }} />
      <div style={{ marginLeft: 78, width: 130, height: 130, border: "12px solid #e9eef7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 80, fontWeight: 800 }}>W</div>
      <div style={{ marginLeft: 55, display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ color: "#aab6c7", fontSize: 22, letterSpacing: 8 }}>WHITE CODE / ACADEMY</div>
        <div style={{ fontSize: 58, fontWeight: 800, letterSpacing: -2 }}>{item.title}</div>
        <div style={{ color: "#aeb9c9", fontSize: 25 }}>{item.subtitle}</div>
      </div>
      <div style={{ position: "absolute", right: 75, top: 42, width: 260, height: 260, border: "2px solid #dce6f5", borderRadius: 160, opacity: 0.12 }} />
      <div style={{ position: "absolute", right: 145, top: 75, fontSize: 150, fontWeight: 700, color: "#f4f7fc" }}>{item.mark}</div>
      <div style={{ position: "absolute", left: 40, right: 40, bottom: 28, height: 1, background: "#dbe5f3", opacity: 0.2 }} />
    </div>,
    { ...size }
  );
}
