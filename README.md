# WHITE CODE — Telegram Mini App Academy

WHITE CODE is a self-paced fullstack programming academy delivered as a Telegram Mini App.

## Stack
- Next.js 15 / React 19 / TypeScript
- Neon hosted PostgreSQL
- Prisma ORM with generated type-safe client
- Server-side Telegram Mini Apps initData verification
- Telegram Bot API webhook for /start
- TON checkout intentionally disabled until transaction verification is implemented

## Database setup
The Neon integration connected to the Vercel project provides:
- `POSTGRES_PRISMA_URL` — pooled Prisma connection
- `POSTGRES_URL_NON_POOLING` — direct connection used for schema synchronization

The Vercel build runs:
1. `prisma db push` to create/update the PostgreSQL schema.
2. `prisma db seed` to insert or update the 24 starter lessons.
3. `next build` to build the Mini App.

For local development:
1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Add the two Neon connection variables from the Neon/Vercel project settings and configure Telegram variables.
4. Run `npm run dev`.

Never commit real database URLs, Telegram tokens, webhook secrets or admin keys.

## Data model
- `students` — one academy profile per Telegram account.
- `tickets` — hashed one-time free access codes.
- `lessons` — published curriculum.
- `lesson_progress` — completed lessons per student.
- `orders` — reserved for future verified payment records.

Ticket redemption is handled in a single Prisma transaction. The Telegram ID has a unique constraint, and the ticket update is conditional on it still being unused. A Telegram account can redeem only one free ticket. This identifies Telegram accounts, not individual people using multiple accounts.

## Required environment variables
- `POSTGRES_PRISMA_URL` and `POSTGRES_URL_NON_POOLING`: provided by the Neon integration.
- `NEXT_PUBLIC_SITE_URL`: deployed Mini App URL.
- `NEXT_PUBLIC_BOT_USERNAME`: Telegram bot username without @.
- `TELEGRAM_BOT_TOKEN`: token from BotFather.
- `TELEGRAM_CHAT_ID`: private learning group ID; the bot must be an administrator with invite-link permission.
- `TELEGRAM_WEBHOOK_SECRET`: random secret used to authenticate Telegram webhook requests.
- `ADMIN_API_KEY`: long random key for protected admin endpoints.

After setting Telegram variables, open the Mini App, go to Profile → Administration, enter the `ADMIN_API_KEY` in the password field and tap **CONNECT TELEGRAM BOT**. This registers the webhook, bot commands and Mini App menu button without a terminal. Then open the bot and send /start.

## Admin
The Mini App profile tab contains a basic ticket generator that calls the protected `POST /api/admin/tickets` endpoint. Keep the admin key private.

## Payments
The $40 TON checkout is not active. Do not accept funds until a trusted TON indexer, exchange-rate source, unique payment memo, destination/amount verification, replay protection and tested fulfillment flow are configured. Never ask learners for seed phrases or private keys. Commercial/payment setup should be handled with an adult because the project owner is under 18.

## Before launch
- Configure the Telegram bot and private learning group.
- Add Telegram and admin environment variables in Vercel.
- Register the Telegram webhook.
- Test ticket redemption, duplicate-account rejection, lesson progress and invite creation.
- Add role-based admin accounts, privacy notice, terms, support and refund policy before commercial launch.
- Add a full code execution/checking system; the practice tab currently contains starter assignments, not an online IDE.

No secrets belong in this repository.
