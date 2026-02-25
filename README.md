# YouTube Comment Radar MVP

Production-shaped MVP SaaS for near-real-time YouTube comment ingestion, scoring, reply-queue ranking, and scheduled digest notifications.

## Architecture
- **Backend**: Fastify + TypeScript + Prisma + Postgres.
- **Schedulers**: Two independent node-cron schedulers:
  - Ingestion scheduler by adaptive tiers (hot 1 min, normal 10 min, cold 6h).
  - Notification scheduler every 5 minutes honoring user frequency + quiet hours.
- **Frontend**: Next.js App Router minimal UI for OAuth connect, tracked videos, queue triage, and settings.

## Core behavior
1. Tracked videos are polled incrementally using per-video cursor `lastSeenPublishedAt`.
2. New comments are upserted idempotently using unique `commentId`.
3. Deterministic scoring computes score + reasons and spam filtering.
4. Top-N comments are deduplicated into `ReplyQueueItem` unless already resolved.
5. Notification scheduler sends digest for `status=new` only, with deep links.

## Local setup
1. `cp .env.example .env`
2. `docker compose up -d`
3. `pnpm install`
4. `pnpm --filter backend prisma:generate`
5. `pnpm --filter backend prisma:migrate`
6. `pnpm dev`

Frontend: http://localhost:3000  
Backend: http://localhost:4000

## YouTube OAuth and ingestion
- Click **Connect YouTube OAuth** in the UI and complete OAuth.
- Add tracked videos in **Videos** page.
- Ingestion scheduler picks by tier and discovers new comments within minutes for hot videos.

## Notification delivery
- Configure frequency, quiet hours, timezone, max digest size under **Settings**.
- Digests are sent via SMTP if configured; otherwise logged to backend output.

## Tests
- `pnpm --filter backend test` covers scoring logic and queue dedup behavior.

## Notes
- MVP uses YouTube Data API only.
- No Gmail parsing and no auto-reply posting.
