# WHITE CODE — Telegram Mini App Academy

WHITE CODE is a self-paced fullstack programming academy delivered as a Telegram Mini App.

## Stack
- Next.js 15 / React 19 / TypeScript
- Server-side Telegram Mini Apps initData verification
- Supabase Postgres with server-only service-role access
- Telegram Bot API webhook for /start
- TON checkout intentionally disabled until transaction verification is configured

## Local development
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`.
3. Configure the required Telegram and Supabase variables.
4. Run `npm run dev`.

## Supabase setup
Run `supabase/schema.sql` in the Supabase SQL Editor. It creates student, ticket, lesson, progress and order tables and seeds 24 starter lessons.

Ticket redemption is atomic: it locks the ticket row, checks whether the Telegram user already has a student record, creates the student and marks the ticket as redeemed in one database transaction. A unique index on students.telegram_user_id prevents a second account for the same Telegram ID.

## Required environment variables
- `NEXT_PUBLIC_SITE_URL`: deployed Mini App URL.
- `NEXT_PUBLIC_BOT_USERNAME`: Telegram bot username without @.
- `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`: Supabase credentials. Never expose the service role key to the browser.
- `TELEGRAM_BOT_TOKEN`: token from BotFather.
- `TELEGRAM_CHAT_ID`: private learning group ID; the bot must be an administrator with invite-link permission.
- `TELEGRAM_WEBHOOK_SECRET`: random secret used to authenticate Telegram webhook requests.
- `ADMIN_API_KEY`: long random key for protected admin endpoints.

After setting variables, call `POST /api/telegram/setup` with `Authorization: Bearer <ADMIN_API_KEY>` to register the webhook. Then open the bot and send /start.

## Admin
The Mini App profile tab contains a basic ticket generator that calls the protected POST /api/admin/tickets endpoint. Keep the admin key private.

## Payments
The $40 TON checkout is not active. Do not accept funds until a trusted TON indexer, exchange-rate source, unique payment memo, destination/amount verification, replay protection and tested fulfillment flow are configured. Never ask learners for seed phrases or private keys.

## Before launch
- Configure a real Telegram bot, group and Supabase project.
- Add environment variables in Vercel.
- Run the SQL schema in Supabase.
- Register the Telegram webhook.
- Test ticket redemption, duplicate-account rejection, lesson progress and invite creation.
- Add role-based admin accounts, privacy notice, terms, support and refund policy before commercial launch.
- Add a full code execution/checking system; the practice tab currently contains starter assignments, not an online IDE.

No secrets belong in this repository.
