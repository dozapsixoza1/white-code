"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, Code2, House, UserRound, LockKeyhole, ArrowRight, CheckCircle2, Ticket, Terminal, X, ChevronRight, Globe, Languages } from "lucide-react";

declare global {
  interface Window { Telegram?: { WebApp?: { initData: string; ready(): void; expand(): void; openTelegramLink?(url: string): void } } }
}
type Lang = "en" | "ru";
type Lesson = { id: string; module_slug: string; title: string; description: string | null; content: string | null; position: number; duration_minutes: number; is_free: boolean };
type Student = { id: string; status: string; access_type: string } | null;
type TGUser = { id: number; firstName: string; lastName: string; username: string; photoUrl: string };
const modules = [
  { slug: "web", tag: "01", en: "The Web", ru: "Веб-разработка", enDesc: "HTML, CSS and responsive interfaces", ruDesc: "HTML, CSS и адаптивные интерфейсы" },
  { slug: "javascript", tag: "02", en: "JavaScript", ru: "JavaScript", enDesc: "Programming fundamentals and browser logic", ruDesc: "Основы программирования и логика браузера" },
  { slug: "react", tag: "03", en: "React", ru: "React", enDesc: "Components and modern frontend", ruDesc: "Компоненты и современный frontend" },
  { slug: "backend", tag: "04", en: "Backend", ru: "Backend", enDesc: "APIs, servers and authentication", ruDesc: "API, серверы и авторизация" },
  { slug: "database", tag: "05", en: "Databases", ru: "Базы данных", enDesc: "SQL, relationships and data modeling", ruDesc: "SQL, связи и моделирование данных" },
  { slug: "ship", tag: "06", en: "Ship", ru: "Запуск проекта", enDesc: "Git, deployment and portfolio projects", ruDesc: "Git, деплой и проекты в портфолио" }
];
const text = {
  en: {
    initializing: "INITIALIZING WHITE CODE", academy: "FULLSTACK DEVELOPMENT ACADEMY", openBot: "OPEN TELEGRAM BOT",
    authRequired: "TELEGRAM AUTHENTICATION REQUIRED", gate: "Open this Mini App from the WHITE CODE Telegram bot. Your Telegram identity keeps your learning progress and ticket access connected to your account.",
    welcome: "Welcome", learningSpace: "YOUR LEARNING SPACE", hero: "Build your", hero2: "next chapter.", intro: "Learn at your own pace. Build things that matter.",
    progress: "YOUR PROGRESS", unlocked: "Academy unlocked", start: "Your journey starts here", completed: "lessons completed", selfPaced: "SELF-PACED", accessRequired: "ACCESS REQUIRED",
    invitation: "INVITATION ACCESS", unlock: "Unlock the academy.", ticketInfo: "Enter a free ticket. One free ticket per Telegram account.", ticketPlaceholder: "WC-XXXXXX-XXXXXXXX", redeem: "REDEEM FREE TICKET", checking: "CHECKING…", pass: "Academy pass: $40 · TON checkout is not accepting payments yet.",
    curriculum: "THE CURRICULUM", path: "Your learning path", viewAll: "VIEW ALL", learn: "Learn.", build: "Build. Ship.", pathDesc: "Six modules. One path from your first webpage to a fullstack product.",
    lab: "PRACTICE LAB", doing: "Learn by", doing2: "doing.", practiceDesc: "Practice tasks connected to the curriculum. Complete each challenge as you learn.",
    challenge1: "Build your first page", challenge1Desc: "Create a profile page with semantic HTML. Add a heading, introduction, list and link, then style it with CSS.",
    challenge2: "JavaScript fundamentals", challenge2Desc: "Create a lesson tracker that stores completed lesson titles in an array and calculates completion percentage.",
    guided: "GUIDED PRACTICE", account: "YOUR ACCOUNT", profile: "Developer", profile2: "profile.", completedLabel: "COMPLETED", access: "ACCESS", lessons: "LESSONS",
    academyAccess: "ACADEMY ACCESS", enrolled: "You are enrolled", noPass: "No active pass", unlockedText: "Your learning path is unlocked.", noAccessText: "Redeem a free ticket on the home screen to activate your student profile.",
    active: "ACTIVE STUDENT", notEnrolled: "NOT ENROLLED", administration: "ADMINISTRATION", controls: "Academy controls", adminInfo: "Admin-only. Keep your API key private. It is sent only to WHITE CODE's protected API.",
    adminKey: "Admin API key", generate: "GENERATE TICKETS", connect: "CONNECT TELEGRAM BOT", check: "CHECK WEBHOOK STATUS", adminHelp: "Registers the bot webhook, commands and Mini App menu button. No terminal needed.",
    home: "Home", learnTab: "Learn", practice: "Practice", profileTab: "Profile", lesson: "LESSON", mark: "MARK AS COMPLETE", done: "COMPLETED",
    selectLanguage: "Choose your language", languageDesc: "You can change this later in your profile.", russian: "Русский", english: "English", saveLanguage: "CONTINUE",
    lessonLocked: "Redeem a ticket to unlock lessons.", lessonDone: "Lesson marked as complete.", saveError: "Could not save progress.", ticketError: "Could not connect to the academy.",
    already: "This Telegram account already has academy access.", invalidTicket: "Invalid or already redeemed ticket.", ticketActivated: "Ticket activated. Your academy access is ready.",
    switchLanguage: "Language", lessonFallback: "Lesson", challenge: "CHALLENGE"
  },
  ru: {
    initializing: "ЗАГРУЖАЕМ WHITE CODE", academy: "АКАДЕМИЯ FULLSTACK-РАЗРАБОТКИ", openBot: "ОТКРЫТЬ TELEGRAM-БОТА",
    authRequired: "ТРЕБУЕТСЯ АВТОРИЗАЦИЯ TELEGRAM", gate: "Откройте Mini App через Telegram-бота WHITE CODE. Прогресс обучения и доступ к билетам будут привязаны к вашему аккаунту Telegram.",
    welcome: "Добро пожаловать", learningSpace: "ВАШЕ ПРОСТРАНСТВО ОБУЧЕНИЯ", hero: "Создай свою", hero2: "следующую главу.", intro: "Учись в своём темпе. Создавай то, что имеет значение.",
    progress: "ВАШ ПРОГРЕСС", unlocked: "Академия разблокирована", start: "Твой путь начинается здесь", completed: "уроков завершено", selfPaced: "В СВОЁМ ТЕМПЕ", accessRequired: "НУЖЕН ДОСТУП",
    invitation: "ДОСТУП ПО ПРИГЛАШЕНИЮ", unlock: "Открой академию.", ticketInfo: "Введи бесплатный билет. Один бесплатный билет на аккаунт Telegram.", ticketPlaceholder: "WC-XXXXXX-XXXXXXXX", redeem: "АКТИВИРОВАТЬ БИЛЕТ", checking: "ПРОВЕРЯЕМ…", pass: "Абонемент академии: $40 · Оплата через TON пока не подключена.",
    curriculum: "ПРОГРАММА ОБУЧЕНИЯ", path: "Твой путь обучения", viewAll: "ВСЕ УРОКИ", learn: "Изучай.", build: "Создавай. Запускай.", pathDesc: "Шесть модулей. Путь от первой веб-страницы до fullstack-продукта.",
    lab: "ПРАКТИЧЕСКАЯ ЛАБОРАТОРИЯ", doing: "Учись через", doing2: "практику.", practiceDesc: "Практические задания связаны с программой обучения. Выполняй их по мере прохождения курса.",
    challenge1: "Создай свою первую страницу", challenge1Desc: "Создай страницу профиля с семантическим HTML. Добавь заголовок, описание, список и ссылку, затем оформи всё с помощью CSS.",
    challenge2: "Основы JavaScript", challenge2Desc: "Создай трекер уроков: сохраняй названия завершённых уроков в массив и рассчитывай процент выполнения.",
    guided: "ПРАКТИЧЕСКОЕ ЗАДАНИЕ", account: "ТВОЙ АККАУНТ", profile: "Профиль", profile2: "разработчика.", completedLabel: "ЗАВЕРШЕНО", access: "ДОСТУП", lessons: "УРОКИ",
    academyAccess: "ДОСТУП К АКАДЕМИИ", enrolled: "Ты зачислен в академию", noPass: "Нет активного абонемента", unlockedText: "Твоя программа обучения разблокирована.", noAccessText: "Активируй бесплатный билет на главной странице, чтобы получить профиль студента.",
    active: "АКТИВНЫЙ СТУДЕНТ", notEnrolled: "НЕ ЗАЧИСЛЕН", administration: "АДМИНИСТРИРОВАНИЕ", controls: "Управление академией", adminInfo: "Только для администратора. Храни API-ключ в секрете. Он отправляется только в защищённый API WHITE CODE.",
    adminKey: "Ключ администратора", generate: "СОЗДАТЬ БИЛЕТЫ", connect: "ПОДКЛЮЧИТЬ TELEGRAM-БОТА", check: "ПРОВЕРИТЬ WEBHOOK", adminHelp: "Настраивает webhook, команды бота и кнопку Mini App. Терминал не нужен.",
    home: "Главная", learnTab: "Обучение", practice: "Практика", profileTab: "Профиль", lesson: "УРОК", mark: "ОТМЕТИТЬ КАК ЗАВЕРШЁННЫЙ", done: "ЗАВЕРШЕНО",
    selectLanguage: "Выберите язык", languageDesc: "Позже язык можно изменить в профиле.", russian: "Русский", english: "English", saveLanguage: "ПРОДОЛЖИТЬ",
    lessonLocked: "Активируй билет, чтобы открыть уроки.", lessonDone: "Урок отмечен как завершённый.", saveError: "Не удалось сохранить прогресс.", ticketError: "Не удалось подключиться к академии.",
    already: "У этого аккаунта Telegram уже есть доступ к академии.", invalidTicket: "Недействительный или уже использованный билет.", ticketActivated: "Билет активирован. Доступ к академии открыт.",
    switchLanguage: "Язык", lessonFallback: "Урок", challenge: "ЗАДАНИЕ"
  }
} as const;

const tg = () => typeof window !== "undefined" ? window.Telegram?.WebApp : undefined;

export default function Home() {
  const [tab, setTab] = useState("home");
  const [initData, setInitData] = useState("");
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<TGUser | null>(null);
  const [student, setStudent] = useState<Student>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [lang, setLang] = useState<Lang>("en");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [ticket, setTicket] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<Lesson | null>(null);
  const [adminKey, setAdminKey] = useState("");
  const [adminCount, setAdminCount] = useState("10");
  const [generated, setGenerated] = useState<string[]>([]);
  const t = text[lang];

  async function saveLanguage(next: Lang) {
    setLang(next);
    setLanguageOpen(false);
    if (initData) {
      try {
        const r = await fetch("/api/auth/language", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ initData, language: next }) });
        if (!r.ok) setNotice(next === "ru" ? "Не удалось сохранить язык." : "Could not save language.");
      } catch { setNotice(next === "ru" ? "Не удалось сохранить язык." : "Could not save language."); }
    }
  }

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  useEffect(() => {
    const app = tg(); app?.ready(); app?.expand();
    const raw = app?.initData || ""; setInitData(raw);
    if (!raw) { setLoading(false); return; }
    fetch("/api/auth/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ initData: raw }) })
      .then(r => r.json()).then(d => {
        if (d.ok) {
          setUser(d.telegramUser); setStudent(d.student);
          if (d.language === "ru" || d.language === "en") setLang(d.language);
          else setLanguageOpen(true);
        } else setNotice(d.error || "Telegram sign-in failed.");
      }).catch(() => setNotice("Connection error.")).finally(() => setLoading(false));
    fetch("/api/lessons", { headers: { "x-telegram-init-data": raw } }).then(r => r.json()).then(d => { if (d.ok) setLessons(d.lessons || []); }).catch(() => {});
    fetch("/api/progress", { headers: { "x-telegram-init-data": raw } }).then(r => r.json()).then(d => { if (d.ok) setDone(d.completed || []); }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!initData) return;
    fetch("/api/lessons", { headers: { "x-telegram-init-data": initData, "x-white-code-language": lang } })
      .then(r => r.json()).then(d => { if (d.ok) setLessons(d.lessons || []); }).catch(() => {});
  }, [lang, initData]);

  const hasAccess = !!student && student.status === "active";
  const name = user?.firstName || user?.username || "Developer";
  const total = lessons.length || 24;
  const groups = useMemo(() => modules.map(m => ({ ...m, lessons: lessons.filter(l => l.module_slug === m.slug) })), [lessons]);

  async function redeem() {
    if (!ticket.trim()) return;
    setBusy(true); setNotice("");
    try {
      const r = await fetch("/api/tickets/redeem", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: ticket, initData, language: lang }) });
      const d = await r.json();
      setNotice(d.message || (lang === "ru" ? "Не удалось активировать билет." : "Ticket could not be redeemed."));
      if (d.ok) {
        setTicket("");
        const me = await fetch("/api/auth/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ initData }) }).then(x => x.json());
        if (me.ok) setStudent(me.student);
        if (d.inviteUrl) tg()?.openTelegramLink?.(d.inviteUrl);
        if (d.invitePending) setNotice(lang === "ru" ? "Билет активирован. Ссылка на сообщество пока не настроена — обратись к администратору." : "Ticket activated. Community invite is not configured yet; contact the administrator.");
      }
    } catch { setNotice(t.ticketError); } finally { setBusy(false); }
  }

  async function completeLesson(lesson: Lesson) {
    setBusy(true);
    try {
      const r = await fetch("/api/progress", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ initData, lessonId: lesson.id }) });
      const d = await r.json();
      if (d.ok) { setDone(v => v.includes(lesson.id) ? v : [...v, lesson.id]); setNotice(t.lessonDone); setSelected(null); }
      else setNotice(d.error || t.saveError);
    } catch { setNotice(t.saveError); } finally { setBusy(false); }
  }

  async function createTickets() {
    setBusy(true);
    try {
      const r = await fetch("/api/admin/tickets", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + adminKey }, body: JSON.stringify({ count: Number(adminCount) }) });
      const d = await r.json(); setGenerated(d.codes || []);
      setNotice(d.ok ? (lang === "ru" ? "Билеты созданы." : "Tickets generated.") : d.error || (lang === "ru" ? "Ошибка авторизации администратора." : "Admin authorization failed."));
    } catch { setNotice(lang === "ru" ? "Генератор билетов недоступен." : "Ticket generator unavailable."); } finally { setBusy(false); }
  }

  async function configureTelegram() {
    setBusy(true); setNotice("");
    try {
      const r = await fetch("/api/telegram/setup", { method: "POST", headers: { authorization: "Bearer " + adminKey } });
      const d = await r.json(); setNotice(d.message || d.error || (d.ok ? "Telegram configured." : "Telegram setup failed."));
    } catch { setNotice(lang === "ru" ? "Не удалось подключиться к Telegram." : "Could not connect to Telegram."); } finally { setBusy(false); }
  }

  async function checkTelegram() {
    setBusy(true); setNotice("");
    try {
      const r = await fetch("/api/telegram/status", { headers: { authorization: "Bearer " + adminKey }, cache: "no-store" });
      const d = await r.json();
      if (!d.ok) { setNotice(d.error || "Could not read Telegram status."); return; }
      const w = d.webhook;
      setNotice("Webhook: " + (w.url || "NOT SET") + " · Pending updates: " + w.pendingUpdateCount + (w.lastErrorMessage ? " · Last error: " + w.lastErrorMessage : " · No recent Telegram delivery error."));
    } catch { setNotice("Could not connect to Telegram status service."); } finally { setBusy(false); }
  }

  if (loading) return <main className="splash"><div className="brand-symbol"><Code2 /></div><span>{t.initializing}</span></main>;
  if (!initData) return <main className="gate"><div className="brand-symbol"><Code2 /></div><div className="eyebrow">{t.academy}</div><h1>WHITE<br/><span>CODE.</span></h1><p>{t.gate}</p><div className="gate-hint"><LockKeyhole size={16}/>{t.authRequired}</div><a className="primary" href={"https://t.me/" + (process.env.NEXT_PUBLIC_BOT_USERNAME || "whitecodes_bot")}>{t.openBot}<ArrowRight size={16}/></a></main>;

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="brand-symbol mini"><Code2 size={17}/></span>WHITE CODE</div><button className="user-chip" onClick={() => { setTab("profile"); setLanguageOpen(true); }}>{user?.photoUrl ? <img src={user.photoUrl} alt=""/> : name.slice(0, 1).toUpperCase()}</button></header>
    {notice && <button className="notice" onClick={() => setNotice("")}>{notice}<X size={14}/></button>}
    <div className="content">
      {tab === "home" && <>
        <section className="hero"><div className="eyebrow"><i/>{t.learningSpace}</div><h1>{t.hero}<br/><span>{t.hero2}</span></h1><p>{t.welcome}, {name}. {t.intro}</p></section>
        <section className="progress-card"><div className="split"><div><div className="eyebrow">{t.progress}</div><strong>{hasAccess ? t.unlocked : t.start}</strong></div><b>{done.length}/{total}</b></div><div className="track"><i style={{ width: (done.length / total * 100) + "%" }}/></div><div className="split muted-text"><span>{done.length} {t.completed}</span><span>{hasAccess ? t.selfPaced : t.accessRequired}</span></div></section>
        {!hasAccess && <section className="ticket-card"><div className="ticket-icon"><Ticket/></div><div className="eyebrow">{t.invitation}</div><h2>{t.unlock}</h2><p>{t.ticketInfo}</p><input value={ticket} onChange={e => setTicket(e.target.value.toUpperCase())} placeholder={t.ticketPlaceholder}/><button className="primary" disabled={busy || !ticket.trim()} onClick={redeem}>{busy ? t.checking : t.redeem}<ArrowRight size={16}/></button><div className="muted-text small-note">{t.pass}</div></section>}
        <div className="section-head"><div><div className="eyebrow">{t.curriculum}</div><h2>{t.path}</h2></div><button onClick={() => setTab("learn")}>{t.viewAll}<ChevronRight size={15}/></button></div>
        <div className="module-list">{modules.slice(0, 3).map(m => <button className="module" key={m.slug} onClick={() => setTab("learn")}><b>{m.tag}</b><span><strong>{lang === "ru" ? m.ru : m.en}</strong><small>{lang === "ru" ? m.ruDesc : m.enDesc}</small></span>{hasAccess ? <ChevronRight size={17}/> : <LockKeyhole size={16}/>}</button>)}</div>
      </>}
      {tab === "learn" && <><section className="page-head"><div className="eyebrow">{t.curriculum} / 01</div><h1>{t.learn}<br/><span>{t.build}</span></h1><p>{t.pathDesc}</p></section>{groups.map(m => <section className="course" key={m.slug}><div className="course-title"><b>{m.tag}</b><span><strong>{lang === "ru" ? m.ru : m.en}</strong><small>{lang === "ru" ? m.ruDesc : m.enDesc}</small></span></div>{m.lessons.map(l => <button className="lesson" key={l.id} onClick={() => { if (!hasAccess) { setTab("home"); setNotice(t.lessonLocked); return; } setSelected(l); }}><BookOpen size={16}/><span>{l.title}<small>{l.duration_minutes} {lang === "ru" ? "мин" : "min"} · {l.description || t.lessonFallback}</small></span>{done.includes(l.id) ? <CheckCircle2 size={17}/> : <ChevronRight size={16}/>}</button>)}</section>)}</>}
      {tab === "practice" && <><section className="page-head"><div className="eyebrow">{t.lab}</div><h1>{t.doing}<br/><span>{t.doing2}</span></h1><p>{t.practiceDesc}</p></section><section className="practice"><Terminal/><div className="eyebrow">{t.challenge} 001</div><h2>{t.challenge1}</h2><p>{t.challenge1Desc}</p><span className="tag">{t.guided}</span></section><section className="practice"><Code2/><div className="eyebrow">{t.challenge} 002</div><h2>{t.challenge2}</h2><p>{t.challenge2Desc}</p><span className="tag">{t.guided}</span></section></>}
      {tab === "profile" && <><section className="page-head"><div className="eyebrow">{t.account}</div><h1>{t.profile}<br/><span>{t.profile2}</span></h1></section><section className="profile-card"><div className="avatar">{user?.photoUrl ? <img src={user.photoUrl} alt=""/> : name.slice(0, 1).toUpperCase()}</div><h2>{name}</h2><p>{user?.username ? "@" + user.username : "Telegram ID · " + user?.id}</p><div className="stats"><div><b>{done.length}</b><small>{t.completedLabel}</small></div><div><b>{hasAccess ? t.active : "—"}</b><small>{t.access}</small></div><div><b>{total}</b><small>{t.lessons}</small></div></div></section><section className="profile-card access"><div className="eyebrow">{t.academyAccess}</div><h3>{hasAccess ? t.enrolled : t.noPass}</h3><p>{hasAccess ? t.unlockedText : t.noAccessText}</p><span className={hasAccess ? "status good" : "status"}>{hasAccess ? t.active : t.notEnrolled}</span></section><section className="profile-card access"><div className="eyebrow">{t.switchLanguage}</div><button className="primary" onClick={() => setLanguageOpen(true)}><Languages size={16}/>{lang === "ru" ? "Русский" : "English"} · {lang === "ru" ? "ИЗМЕНИТЬ" : "CHANGE"}</button></section><section className="profile-card admin"><div className="eyebrow">{t.administration}</div><h3>{t.controls}</h3><p>{t.adminInfo}</p><input type="password" value={adminKey} onChange={e => setAdminKey(e.target.value)} placeholder={t.adminKey}/><div className="admin-row"><input type="number" min="1" max="100" value={adminCount} onChange={e => setAdminCount(e.target.value)}/><button className="primary" disabled={!adminKey || busy} onClick={createTickets}>{t.generate}</button></div><button className="primary" disabled={!adminKey || busy} onClick={configureTelegram}>{t.connect}</button><button className="primary" disabled={!adminKey || busy} onClick={checkTelegram}>{t.check}</button><p className="muted-text small-note">{t.adminHelp}</p>{generated.length > 0 && <textarea readOnly value={generated.join("\n")}/>}</section></>}
    </div>
    {selected && <div className="lesson-overlay"><button className="close" onClick={() => setSelected(null)}><X/></button><div className="eyebrow">WHITE CODE / {t.lesson}</div><h2>{selected.title}</h2><p className="lesson-description">{selected.description}</p><article>{selected.content}</article><button className="primary" disabled={busy || done.includes(selected.id)} onClick={() => completeLesson(selected)}><CheckCircle2 size={17}/>{done.includes(selected.id) ? t.done : t.mark}</button></div>}
    <nav className="bottom-nav">{[[House, "home", t.home], [BookOpen, "learn", t.learnTab], [Code2, "practice", t.practice], [UserRound, "profile", t.profileTab]].map(([Icon, key, label]: any) => <button key={key} className={tab === key ? "active" : ""} onClick={() => { setSelected(null); setTab(key); }}><Icon size={20}/><span>{label}</span></button>)}</nav>
    {languageOpen && <div className="language-overlay"><section className="language-card"><div className="brand-symbol"><Globe/></div><div className="eyebrow">WHITE CODE</div><h2>{t.selectLanguage}</h2><p>{t.languageDesc}</p><button className={"language-option " + (lang === "ru" ? "chosen" : "")} onClick={() => setLang("ru")}>🇷🇺 <span>Русский</span>{lang === "ru" && <CheckCircle2/>}</button><button className={"language-option " + (lang === "en" ? "chosen" : "")} onClick={() => setLang("en")}>🇬🇧 <span>English</span>{lang === "en" && <CheckCircle2/>}</button><button className="primary" onClick={() => saveLanguage(lang)}>{t.saveLanguage}<ArrowRight size={16}/></button></section></div>}
  </main>;
}
