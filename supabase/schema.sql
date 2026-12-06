create extension if not exists pgcrypto;
create table if not exists public.students (
 id uuid primary key default gen_random_uuid(),
 telegram_user_id bigint unique,
 display_name text,
 status text not null default 'active' check(status in ('active','revoked')),
 created_at timestamptz not null default now()
);
create table if not exists public.tickets (
 id uuid primary key default gen_random_uuid(),
 code_hash text not null unique,
 kind text not null default 'free' check(kind in ('free')),
 redeemed_by uuid references public.students(id),
 redeemed_at timestamptz,
 created_at timestamptz not null default now()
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
alter table public.orders enable row level security;
create or replace function public.redeem_ticket(p_code text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare t public.tickets%rowtype; s public.students%rowtype;
begin
 select * into t from public.tickets where code_hash=encode(digest(upper(trim(p_code)),'sha256'),'hex') for update;
 if not found or t.redeemed_at is not null then return jsonb_build_object('ok',false,'message','Invalid or already redeemed ticket'); end if;
 insert into public.students default values returning * into s;
 update public.tickets set redeemed_by=s.id,redeemed_at=now() where id=t.id;
 return jsonb_build_object('ok',true,'student_id',s.id,'message','Ticket redeemed. Telegram account linking is required before issuing a private invite.');
end $$;
revoke all on function public.redeem_ticket(text) from public,anon,authenticated;
grant execute on function public.redeem_ticket(text) to service_role;
