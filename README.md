# WHITE CODE — Fullstack Academy

Dark, motion-led website for a self-paced fullstack programming academy.

## Stack
- Next.js 15, React 19, TypeScript
- Framer Motion and Lucide
- Supabase Postgres (server-side service role only)
- Telegram community and TON checkout integration (staged)

## Local development
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Supabase
Run `supabase/schema.sql` in the Supabase SQL editor. Never expose `SUPABASE_SERVICE_ROLE_KEY` in browser code.

## Production checklist
- Configure Supabase URL and service role key.
- Implement Telegram identity linking and single-use invite generation.
- Configure TON receiver, quote source, on-chain confirmation, replay protection and webhook/worker.
- Add admin authentication, audit logs and ticket generation.
- Add privacy, refund, terms and support pages before taking real payments.

**Payments are deliberately disabled until trusted TON verification is configured.** Never issue access based only on a user-supplied transaction hash or comment.
