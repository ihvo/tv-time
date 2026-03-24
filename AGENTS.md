<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Engineering Guide

See [`docs/architecture.md`](docs/architecture.md) for full system design, data sources, schema, and local setup instructions.

## Key conventions

- **Prisma 7** — breaking changes from v5/v6. The datasource URL lives in `prisma.config.ts`, not `schema.prisma`. The client uses `@prisma/adapter-pg` (pass a `PoolConfig`, not a `pg.Pool`). Generated types live in `app/generated/prisma/` — import from sub-paths (`/client`, `/models`, `/enums`), not the directory root.

- **Next.js App Router** — catalog pages (`/movies`, `/shows`) are `force-dynamic` Server Components that query Postgres directly via Prisma. No client-side data fetching on catalog pages.

- **Ingestion is separate** — `ingestion/` scripts run standalone via `npm run ingest` (uses `tsx`). They import from relative paths (`../app/generated/prisma/...`), not `@/` aliases.

- **No `pg` package** — Prisma's adapter bundles its own `pg` types. Do not install `pg` or `@types/pg` directly; it causes type conflicts.

- **Tailwind 4** — config is CSS-first (`@import "tailwindcss"` in globals.css). No `tailwind.config.js`.

## Required environment variables

| Variable | Where used |
|---|---|
| `DATABASE_URL` | Prisma client + ingestion |
| `TMDB_API_KEY` | `ingestion/tmdb.ts` |
| `OMDB_API_KEY` | `ingestion/omdb.ts` |

## Common commands

```bash
npm run dev          # start Postgres container + Next.js dev server
npm run build        # prisma generate + next build
npm run ingest       # run daily ingestion script manually
npx prisma migrate dev --name <name>   # apply schema changes
npx prisma studio                      # browse the database
```

