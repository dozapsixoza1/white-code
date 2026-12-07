"use client";
import { useEffect,useMemo,useState } from "react";
import { BookOpen,Code2,House,UserRound,LockKeyhole,ArrowRight,CheckCircle2,Ticket,Terminal,X,ChevronRight,ShieldCheck } from "lucide-react";

declare global { interface Window { Telegram?: { WebApp?: { initData:string; ready():void; expand():void; openTelegramLink?(url:string):void } } } }
type Lesson={id:string;module_slug:string;title:string;description:string|null;content:string|null;position:number;duration_minutes:number;is_free:boolean};
type Student={id:string;status:string;access_type:string}|null;
type TGUser={id:number;firstName:string;lastName:string;username:string;photoUrl:string};
const modules=[
 {slug:"web",name:"The Web",tag:"01",desc:"HTML, CSS and responsive interfaces"},
 {slug:"javascript",name:"JavaScript",tag:"02",desc:"Programming fundamentals and browser logic"},
 {slug:"react",name:"React",tag:"03",desc:"Components and modern frontend"},
 {slug:"backend",name:"Backend",tag:"04",desc:"APIs, servers and authentication"},
 {slug:"database",name:"Databases",tag:"05",desc:"SQL, relationships and data modeling"},
 {slug:"ship",name:"Ship",tag:"06",desc:"Git, deployment and portfolio projects"}
];
const tg=()=>typeof window!=="undefined"?window.Telegram?.WebApp:undefined;
export default function Home(){
 const [tab,setTab]=useState("home"),[initData,setInitData]=useState(""),[loading,setLoading]=useState(true),[user,setUser]=useState<TGUser|null>(null),[student,setStudent]=useState<Student>(null),[lessons,setLessons]=useState<Lesson[]>([]),[done,setDone]=useState<string[]>([]);
 const [ticket,setTicket]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[selected,setSelected]=useState<Lesson|null>(null);
 const [adminKey,setAdminKey]=useState(""),[adminCount,setAdminCount]=useState("10"),[generated,setGenerated]=useState<string[]>([]);
 useEffect(()=>{
  const app=tg();app?.ready();app?.expand();const raw=app?.initData||"";setInitData(raw);
  if(!raw){setLoading(false);return;}
  fetch("/api/auth/me",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData:raw})}).then(r=>r.json()).then(d=>{if(d.ok){setUser(d.telegramUser);setStudent(d.student);}else setNotice(d.error||"Telegram sign-in failed.");}).catch(()=>setNotice("Connection error.")).finally(()=>setLoading(false));
  fetch("/api/lessons",{headers:{"x-telegram-init-data":raw}}).then(r=>r.json()).then(d=>{if(d.ok)setLessons(d.lessons||[]);}).catch(()=>{});
  fetch("/api/progress",{headers:{"x-telegram-init-data":raw}}).then(r=>r.json()).then(d=>{if(d.ok)setDone(d.completed||[]);}).catch(()=>{});
 },[]);
 const hasAccess=!!student&&student.status==="active",name=user?.firstName||user?.username||"Developer",total=lessons.length||24;
 const groups=useMemo(()=>modules.map(m=>({...m,lessons:lessons.filter(l=>l.module_slug===m.slug)})),[lessons]);
 async function redeem(){
  if(!ticket.trim())return;setBusy(true);setNotice("");
  try{const r=await fetch("/api/tickets/redeem",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code:ticket,initData})}),d=await r.json();setNotice(d.message||"Ticket could not be redeemed.");
   if(d.ok){setTicket("");const me=await fetch("/api/auth/me",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData})}).then(x=>x.json());if(me.ok)setStudent(me.student);if(d.inviteUrl)tg()?.openTelegramLink?.(d.inviteUrl);if(d.invitePending)setNotice("Ticket activated. Community invite is not configured yet; contact the academy administrator.");}
  }catch{setNotice("Could not connect to the academy.");}finally{setBusy(false);}
 }
 async function completeLesson(lesson:Lesson){
  setBusy(true);try{const r=await fetch("/api/progress",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData,lessonId:lesson.id})}),d=await r.json();if(d.ok){setDone(v=>v.includes(lesson.id)?v:[...v,lesson.id]);setNotice("Lesson marked as complete.");setSelected(null);}else setNotice(d.error||"Could not save progress.");}catch{setNotice("Could not save progress.");}finally{setBusy(false);}
 }
 async function createTickets(){
  setBusy(true);try{const r=await fetch("/api/admin/tickets",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+adminKey},body:JSON.stringify({count:Number(adminCount)})}),d=await r.json();setGenerated(d.codes||[]);setNotice(d.ok?"Tickets generated.":d.error||"Admin authorization failed.");}catch{setNotice("Ticket generator unavailable.");}finally{setBusy(false);}
 }
 async function configureTelegram(){
  setBusy(true);setNotice("");
  try{const r=await fetch("/api/telegram/setup",{method:"POST",headers:{authorization:"Bearer "+adminKey}}),d=await r.json();setNotice(d.message||d.error||(d.ok?"Telegram configured.":"Telegram setup failed."));}
  catch{setNotice("Could not connect to Telegram setup service.");}
  finally{setBusy(false);}
 }
 async function checkTelegram(){
  setBusy(true);setNotice("");
  try{const r=await fetch("/api/telegram/status",{headers:{authorization:"Bearer "+adminKey},cache:"no-store"}),d=await r.json();
   if(!d.ok){setNotice(d.error||"Could not read Telegram status.");return;}
   const w=d.webhook;
   setNotice("Webhook: "+(w.url||"NOT SET")+" · Pending updates: "+w.pendingUpdateCount+(w.lastErrorMessage?" · Last error: "+w.lastErrorMessage:" · No recent Telegram delivery error."));
  }catch{setNotice("Could not connect to Telegram status service.");}
  finally{setBusy(false);}
 }
 if(loading)return <main className="splash"><div className="brand-symbol"><Code2/></div><span>INITIALIZING WHITE CODE</span></main>;
 if(!initData)return <main className="gate"><div className="brand-symbol"><Code2/></div><div className="eyebrow">FULLSTACK DEVELOPMENT ACADEMY</div><h1>WHITE<br/><span>CODE.</span></h1><p>Open this Mini App from the WHITE CODE Telegram bot. Telegram securely provides your account identity so your free ticket can only be used once.</p><div className="gate-hint"><LockKeyhole size={16}/> TELEGRAM AUTHENTICATION REQUIRED</div><a className="primary" href={"https://t.me/"+(process.env.NEXT_PUBLIC_BOT_USERNAME||"whitecodes_bot")}>OPEN TELEGRAM BOT <ArrowRight size={16}/></a><small>Configure NEXT_PUBLIC_BOT_USERNAME with your bot username.</small></main>;
 return <main className="shell">
  <header className="topbar"><div className="brand"><span className="brand-symbol mini"><Code2 size={17}/></span>WHITE CODE</div><div className="user-chip">{user?.photoUrl?<img src={user.photoUrl} alt=""/>:name.slice(0,1).toUpperCase()}</div></header>
  {notice&&<button className="notice" onClick={()=>setNotice("")}>{notice}<X size={14}/></button>}
  <div className="content">
   {tab==="home"&&<><section className="hero"><div className="eyebrow"><i/> YOUR LEARNING SPACE</div><h1>Build your<br/><span>next chapter.</span></h1><p>Welcome, {name}. Learn at your own pace. Build things that matter.</p></section>
    <section className="progress-card"><div className="split"><div><div className="eyebrow">YOUR PROGRESS</div><strong>{hasAccess?"Academy unlocked":"Your journey starts here"}</strong></div><b>{done.length}/{total}</b></div><div className="track"><i style={{width:(done.length/total*100)+"%"}}/></div><div className="split muted-text"><span>{done.length} lessons completed</span><span>{hasAccess?"SELF-PACED":"ACCESS REQUIRED"}</span></div></section>
    {!hasAccess&&<section className="ticket-card"><div className="ticket-icon"><Ticket/></div><div className="eyebrow">INVITATION ACCESS</div><h2>Unlock the academy.</h2><p>Enter a free ticket. One free ticket per Telegram account, even if you change devices.</p><input value={ticket} onChange={e=>setTicket(e.target.value.toUpperCase())} placeholder="WC-XXXXXX-XXXXXXXX"/><button className="primary" disabled={busy||!ticket.trim()} onClick={redeem}>{busy?"CHECKING…":"REDEEM FREE TICKET"} <ArrowRight size={16}/></button><div className="muted-text small-note">Academy pass: $40 · TON checkout is being prepared and is not accepting payments yet.</div></section>}
    <div className="section-head"><div><div className="eyebrow">THE CURRICULUM</div><h2>Your learning path</h2></div><button onClick={()=>setTab("learn")}>VIEW ALL <ChevronRight size={15}/></button></div>
    <div className="module-list">{modules.slice(0,3).map(m=><button className="module" key={m.slug} onClick={()=>setTab("learn")}><b>{m.tag}</b><span><strong>{m.name}</strong><small>{m.desc}</small></span>{hasAccess?<ChevronRight size={17}/>:<LockKeyhole size={16}/>}</button>)}</div>
   </>}
   {tab==="learn"&&<><section className="page-head"><div className="eyebrow">THE CURRICULUM / 01</div><h1>Learn.<br/><span>Build. Ship.</span></h1><p>Six modules. One path from your first webpage to a fullstack product.</p></section>{groups.map(m=><section className="course" key={m.slug}><div className="course-title"><b>{m.tag}</b><span><strong>{m.name}</strong><small>{m.desc}</small></span></div>{m.lessons.map(l=><button className="lesson" key={l.id} onClick={()=>{if(!hasAccess){setTab("home");setNotice("Redeem a ticket to unlock lessons.");return;}setSelected(l);}}><BookOpen size={16}/><span>{l.title}<small>{l.duration_minutes} min · {l.description||"Lesson"}</small></span>{done.includes(l.id)?<CheckCircle2 size={17}/>:<ChevronRight size={16}/>}</button>)}</section>)}</>}
   {tab==="practice"&&<><section className="page-head"><div className="eyebrow">PRACTICE LAB</div><h1>Learn by<br/><span>doing.</span></h1><p>Practice tasks are connected to the curriculum. Complete each challenge as you learn.</p></section><section className="practice"><Terminal/><div className="eyebrow">CHALLENGE 001</div><h2>Build your first page</h2><p>Create a profile page with semantic HTML. Add a heading, introduction, list and link, then style it with CSS.</p><span className="tag">GUIDED PRACTICE</span></section><section className="practice"><Code2/><div className="eyebrow">CHALLENGE 002</div><h2>JavaScript fundamentals</h2><p>Create a lesson tracker that stores completed lesson titles in an array and calculates completion percentage.</p><span className="tag">GUIDED PRACTICE</span></section></>}
   {tab==="profile"&&<><section className="page-head"><div className="eyebrow">YOUR ACCOUNT</div><h1>Developer<br/><span>profile.</span></h1></section><section className="profile-card"><div className="avatar">{user?.photoUrl?<img src={user.photoUrl} alt=""/>:name.slice(0,1).toUpperCase()}</div><h2>{name}</h2><p>{user?.username?"@"+user.username:"Telegram ID · "+user?.id}</p><div className="stats"><div><b>{done.length}</b><small>COMPLETED</small></div><div><b>{hasAccess?"ACTIVE":"—"}</b><small>ACCESS</small></div><div><b>{total}</b><small>LESSONS</small></div></div></section><section className="profile-card access"><div className="eyebrow">ACADEMY ACCESS</div><h3>{hasAccess?"You are enrolled":"No active pass"}</h3><p>{hasAccess?"Your learning path is unlocked.":"Redeem a free ticket on the home screen to activate your student profile."}</p><span className={hasAccess?"status good":"status"}>{hasAccess?"ACTIVE STUDENT":"NOT ENROLLED"}</span></section><section className="profile-card admin"><div className="eyebrow">ADMINISTRATION</div><h3>Academy controls</h3><p>Admin-only. Keep your API key private. It is sent only to WHITE CODE's protected API.</p><input type="password" value={adminKey} onChange={e=>setAdminKey(e.target.value)} placeholder="Admin API key"/><div className="admin-row"><input type="number" min="1" max="100" value={adminCount} onChange={e=>setAdminCount(e.target.value)}/><button className="primary" disabled={!adminKey||busy} onClick={createTickets}>GENERATE TICKETS</button></div><button className="primary" disabled={!adminKey||busy} onClick={configureTelegram}>CONNECT TELEGRAM BOT</button><button className="primary" disabled={!adminKey||busy} onClick={checkTelegram}>CHECK WEBHOOK STATUS</button><p className="muted-text small-note">Registers the bot webhook, commands and Mini App menu button. No terminal or Termux needed.</p>{generated.length>0&&<textarea readOnly value={generated.join("\n")}/>}</section></>}
  </div>
  {selected&&<div className="lesson-overlay"><button className="close" onClick={()=>setSelected(null)}><X/></button><div className="eyebrow">WHITE CODE / LESSON</div><h2>{selected.title}</h2><p className="lesson-description">{selected.description}</p><article>{selected.content}</article><button className="primary" disabled={busy||done.includes(selected.id)} onClick={()=>completeLesson(selected)}><CheckCircle2 size={17}/>{done.includes(selected.id)?"COMPLETED":"MARK AS COMPLETE"}</button></div>}
  <nav className="bottom-nav">{[[House,"home","Home"],[BookOpen,"learn","Learn"],[Code2,"practice","Practice"],[UserRound,"profile","Profile"]].map(([Icon,key,label]:any)=><button key={key} className={tab===key?"active":""} onClick={()=>{setSelected(null);setTab(key);}}><Icon size={20}/><span>{label}</span></button>)}</nav>
 </main>;
}