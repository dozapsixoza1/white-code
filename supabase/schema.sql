create extension if not exists pgcrypto;

create table if not exists public.students (
 id uuid primary key default gen_random_uuid(),
 telegram_user_id bigint unique,
 display_name text,
 status text not null default 'active' check(status in ('active','revoked')),
 access_type text not null default 'free' check(access_type in ('free','paid','admin')),
 created_at timestamptz not null default now()
);
alter table public.students add column if not exists access_type text not null default 'free';
alter table public.students add column if not exists display_name text;
create unique index if not exists students_telegram_user_id_uidx on public.students(telegram_user_id) where telegram_user_id is not null;

create table if not exists public.tickets (
 id uuid primary key default gen_random_uuid(),
 code_hash text not null unique,
 code_hint text not null default '----',
 kind text not null default 'free' check(kind in ('free')),
 redeemed_by uuid references public.students(id),
 redeemed_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.tickets add column if not exists code_hint text not null default '----';

create table if not exists public.lessons (
 id uuid primary key default gen_random_uuid(),
 module_slug text not null,
 title text not null,
 description text,
 content text not null default '',
 position integer not null,
 duration_minutes integer not null default 10,
 is_free boolean not null default false,
 published boolean not null default true,
 created_at timestamptz not null default now(),
 unique(module_slug,position)
);

create table if not exists public.lesson_progress (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references public.students(id) on delete cascade,
 lesson_id uuid not null references public.lessons(id) on delete cascade,
 completed_at timestamptz not null default now(),
 unique(student_id,lesson_id)
);

create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(),
 code text not null unique,
 amount_usd numeric(10,2) not null default 40,
 amount_nano bigint,
 status text not null default 'pending' check(status in ('pending','paid','expired','refunded')),
 tx_hash text unique,
 telegram_user_id bigint,
 created_at timestamptz not null default now(),
 paid_at timestamptz
);

alter table public.students enable row level security;
alter table public.tickets enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.orders enable row level security;

drop function if exists public.redeem_ticket(text);
drop function if exists public.redeem_ticket(text,bigint,text);
create or replace function public.redeem_ticket(p_code text,p_telegram_user_id bigint,p_display_name text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
 t public.tickets%rowtype;
 s public.students%rowtype;
begin
 if p_telegram_user_id is null or p_telegram_user_id<=0 then
  return jsonb_build_object('ok',false,'message','Telegram account could not be verified');
 end if;
 if exists(select 1 from public.students where telegram_user_id=p_telegram_user_id) then
  return jsonb_build_object('ok',false,'message','This Telegram account already has an academy profile or has used its free access');
 end if;
 select * into t from public.tickets
 where code_hash=encode(digest(upper(trim(p_code)),'sha256'),'hex')
 for update;
 if not found or t.redeemed_at is not null then
  return jsonb_build_object('ok',false,'message','Invalid or already redeemed ticket');
 end if;
 begin
  insert into public.students(telegram_user_id,display_name,access_type)
  values(p_telegram_user_id,left(coalesce(p_display_name,'WHITE CODE student'),120),'free')
  returning * into s;
 exception when unique_violation then
  return jsonb_build_object('ok',false,'message','This Telegram account already has an academy profile');
 end;
 update public.tickets set redeemed_by=s.id,redeemed_at=now() where id=t.id;
 return jsonb_build_object('ok',true,'student_id',s.id,'message','Ticket redeemed');
end;
$$;
revoke all on function public.redeem_ticket(text,bigint,text) from public,anon,authenticated;
grant execute on function public.redeem_ticket(text,bigint,text) to service_role;

insert into public.lessons(module_slug,title,description,content,position,duration_minutes,is_free)
values
('web','How the web works','Browsers, servers, requests and responses.','A website is delivered through a request-response cycle. Your browser requests a resource, a server responds with HTML, CSS, JavaScript, images or data, and the browser renders the result.\n\nKey ideas:\n- Browser: the application that displays a website.\n- Server: a computer that responds to requests.\n- URL: the address of a resource.\n- HTTP: the protocol browsers and servers use to communicate.\n\nTask: open Developer Tools in your browser and inspect the Network tab while loading a page.',1,12,true),
('web','HTML foundations','Build the structure of a page.','HTML describes the meaning and structure of page content. Use headings, paragraphs, links, lists, images and semantic landmarks.\n\nExample:\n<h1>My first page</h1>\n<p>I am learning to build for the web.</p>\n<a href=\"https://example.com\">A link</a>\n\nTask: create a profile page with a heading, paragraph, list of interests and a link.',2,20,false),
('web','CSS and layout','Style pages with the box model and Flexbox.','CSS controls presentation. Select elements with selectors and style their color, spacing, typography and layout. The box model consists of content, padding, border and margin.\n\nTask: style your profile page, then use display:flex to align two cards.',3,25,false),
('web','Responsive design','Make interfaces adapt to different screens.','Responsive design uses flexible layouts, relative units and media queries. Start with a narrow layout, then add breakpoints where the design needs them.\n\nTask: make your profile page comfortable on a 360px-wide screen and a desktop screen.',4,20,false),
('javascript','Variables and data','Store and transform information.','JavaScript variables are declared with const and let. Common values include strings, numbers, booleans, arrays, objects and null.\n\nExample:\nconst student = { name: \"Alex\", lessons: 3 };\n\nTask: create an object describing a course and print its title and lesson count.',5,20,false),
('javascript','Conditions and loops','Make programs choose and repeat.','Use if/else for decisions and for/of to iterate through collections. Keep conditions readable and avoid repeating the same logic.\n\nTask: loop through an array of lesson titles and print each one with its number.',6,20,false),
('javascript','Functions','Package reusable logic.','Functions accept inputs, perform work and may return a result. Prefer small functions with clear names and predictable outputs.\n\nTask: write a function that calculates the percentage of completed lessons.',7,20,false),
('javascript','Async JavaScript','Work with promises and network requests.','Network operations take time. async/await makes promise-based code easier to read. Always handle errors with try/catch.\n\nTask: fetch data from a public JSON endpoint and render a loading, success and error state.',8,25,false),
('react','Components and JSX','Build interfaces from reusable pieces.','React components are functions that return UI. JSX lets you describe markup in JavaScript. Split repeated UI into components.\n\nTask: build a reusable CourseCard component that receives a title and description.',9,25,false),
('react','Props and state','Make components respond to user input.','Props pass information into components. State stores values that change over time. Use event handlers to update state.\n\nTask: create a counter and a filterable list.',10,25,false),
('react','Hooks','Manage state and side effects.','useState stores local state. useEffect synchronizes with external systems. Keep hooks at the top level of components.\n\nTask: load a list of items when a component mounts and show loading and error states.',11,25,false),
('react','Routing and forms','Create multi-screen experiences.','A modern app often has routes and forms. Validate input, provide clear feedback and avoid trusting client-side validation alone.\n\nTask: build a registration form with required fields and validation messages.',12,25,false),
('backend','Node.js foundations','Run JavaScript on the server.','Node.js runs JavaScript outside the browser. Server code can read environment variables, access databases and expose HTTP endpoints.\n\nTask: create a small server endpoint that returns a JSON health status.',13,25,false),
('backend','REST APIs','Design predictable endpoints.','REST APIs expose resources through HTTP methods such as GET, POST, PATCH and DELETE. Return suitable status codes and validate input.\n\nTask: design endpoints for listing, creating and completing lessons.',14,25,false),
('backend','Authentication','Understand identity and sessions.','Authentication verifies who a user is. Authorization decides what that user may do. Never trust an identity supplied only by the browser.\n\nTask: draw the sign-in flow for a learning app and mark which checks happen on the server.',15,25,false),
('backend','Validation and security','Treat all incoming data as untrusted.','Validate request bodies, limit input sizes, protect secrets on the server, use parameterized database operations and return generic errors to clients.\n\nTask: list validation rules for a ticket redemption endpoint.',16,25,false),
('database','Relational data','Model entities and relationships.','Relational databases store data in tables. Primary keys identify rows; foreign keys connect related records. Unique constraints prevent duplicates.\n\nTask: sketch tables for students, courses, lessons and progress.',17,25,false),
('database','SQL essentials','Read and change structured data.','SELECT reads data, INSERT adds rows, UPDATE changes rows and DELETE removes rows. WHERE filters records and ORDER BY sorts them.\n\nTask: write a query that lists completed lessons for one student.',18,25,false),
('database','Supabase','Connect an application to Postgres.','Supabase provides a hosted Postgres database and APIs. Row Level Security controls which rows a client may access. Keep service-role keys on the server only.\n\nTask: create a lessons table and enable read policies for published lessons.',19,25,false),
('database','Database security','Protect data at the database boundary.','Use constraints, transactions, least-privilege access and Row Level Security. For one-time actions, make validation and state changes atomic.\n\nTask: explain why a one-use ticket must be redeemed in one database transaction.',20,25,false),
('ship','Git and GitHub','Track changes and collaborate.','Git records snapshots of your project. Branches let you work independently; commits describe meaningful changes; remotes share code.\n\nTask: create a repository, commit a small change and open a pull request.',21,20,false),
('ship','Environment variables','Keep configuration out of source code.','Environment variables configure deployments. Never commit API tokens, database passwords or private keys. Use separate values for development and production.\n\nTask: create an .env.example with blank placeholders and add the real .env file to .gitignore.',22,15,false),
('ship','Deploy with Vercel','Publish a web application.','A deployment builds your application and makes it available online. Check build logs, environment variables and runtime logs when troubleshooting.\n\nTask: deploy a small Next.js project and verify its production URL.',23,25,false),
('ship','Final fullstack project','Combine frontend, backend and data.','Plan a small product, design its data model, implement the interface and API, add authentication, test important flows and deploy it.\n\nDeliverable: a responsive learning tracker with lessons, progress and a protected admin workflow.',24,60,false)
on conflict(module_slug,position) do nothing;
