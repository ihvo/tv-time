# Architecture

TV Time is a movie and TV show catalog that helps you decide what to watch next. It displays releases in reverse chronological order, grouped by month, with Rotten Tomatoes and Metacritic scores alongside each title.

---

## Goals

- Fast, snappy UI — no loading spinners on catalog pages
- Daily-fresh data without burdening the frontend
- Simple enough to run solo without ops overhead

## Non-goals (v1)

- User accounts or watchlists
- Search or filtering
- Real-time data

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Database | PostgreSQL 17 |
| ORM | Prisma 7 |
| Styling | Tailwind CSS 4 |
| Movie/TV metadata | [TMDB API](https://developer.themoviedb.org/) |
| Ratings | [OMDB API](https://www.omdbapi.com/) |

---

## Architecture

```
┌─────────────────────────────────┐
│         Ingestion Job           │  ← runs daily (GitHub Actions cron)
│  (Node.js script, standalone)   │
│                                 │
│  1. TMDB: discover movies/shows │
│     released in the last 2 years│
│  2. OMDB: fetch RT + Metacritic │
│     scores (bridged via IMDb ID)│
│  3. Upsert → PostgreSQL         │
└───────────────┬─────────────────┘
                │
         ┌──────▼──────┐
         │  PostgreSQL  │
         │  media table │
         └──────┬───────┘
                │ Prisma
┌───────────────▼─────────────────┐
│         Next.js App             │
│  /movies   → Server Component   │
│  /shows    → Server Component   │
│                                 │
│  Reads DB directly at request   │
│  time — no client-side fetching │
└─────────────────────────────────┘
```

Catalog pages are `force-dynamic` Server Components. They query the database on each request and render fully on the server — the browser receives finished HTML with no loading states.

---

## Data Sources

### TMDB
Used for discovery, metadata, and poster images.

- `/discover/movie` and `/discover/tv` — paginated, filtered to last 2 years, sorted by release date descending
- `/movie/{id}` — fetches `imdb_id` per movie (needed to bridge to OMDB)
- `/tv/{id}/external_ids` — fetches `imdb_id` per TV show
- Poster images are served from `https://image.tmdb.org/t/p/w342`

### OMDB
Used exclusively for ratings. Neither Rotten Tomatoes nor Metacritic have public APIs; OMDB aggregates both.

- `?i={imdb_id}&tomatoes=true` — returns a `Ratings` array containing RT percentage and Metacritic score
- Free tier: 1,000 requests/day. Sufficient for daily delta ingestion.

---

## Database Schema

```prisma
model Media {
  id          Int       @id @default(autoincrement())
  tmdbId      Int
  imdbId      String?
  type        MediaType           // movie | tv
  title       String
  releaseDate DateTime  @db.Date
  posterUrl   String?
  rtScore     Int?                // Rotten Tomatoes % (0–100)
  metacritic  Int?                // Metacritic score (0–100)
  ingestedAt  DateTime  @default(now())

  @@unique([tmdbId, type])
  @@index([type, releaseDate(sort: Desc)])
}
```

Single flat table — no joins needed for the catalog display. The composite index on `(type, release_date DESC)` makes page queries fast.

---

## Project Structure

```
tv-time/
├── app/
│   ├── movies/page.tsx         # Movies screen (Server Component)
│   ├── shows/page.tsx          # TV Shows screen (Server Component)
│   ├── layout.tsx              # App shell with nav
│   ├── page.tsx                # Redirects / → /movies
│   └── globals.css
├── components/
│   ├── MediaCard.tsx           # Poster, title, RT badge, Metacritic badge
│   ├── MonthGroup.tsx          # Month heading + MediaCard grid
│   └── NavLink.tsx             # Client component for active nav state
├── lib/
│   ├── db.ts                   # Prisma client singleton (with adapter-pg)
│   └── queries.ts              # getMovies() / getShows() grouped by month
├── ingestion/
│   ├── run.ts                  # Entry point: npm run ingest
│   ├── tmdb.ts                 # TMDB API client
│   └── omdb.ts                 # OMDB API client
├── prisma/
│   └── schema.prisma
├── prisma.config.ts            # Prisma 7 config (datasource URL lives here)
├── docker-compose.yml          # Local Postgres
└── .github/
    └── workflows/
        └── ingest.yml          # Daily ingestion cron
```

---

## Ingestion

Run manually: `npm run ingest`

The script:
1. Paginates TMDB discover endpoints for movies and TV shows released in the last 2 years
2. For each title, fetches its IMDb ID from TMDB
3. Fetches RT and Metacritic scores from OMDB using that IMDb ID
4. Upserts into the `media` table — skips titles that already have both scores

The GitHub Actions workflow (`.github/workflows/ingest.yml`) runs this at 06:00 UTC daily. It requires three repository secrets: `DATABASE_URL`, `TMDB_API_KEY`, `OMDB_API_KEY`.

---

## Local Development

### Prerequisites
- Docker (for Postgres)
- Node.js 20+
- TMDB API key — free at https://developer.themoviedb.org/
- OMDB API key — free at https://www.omdbapi.com/apikey.aspx

### Setup

```bash
cp .env.example .env          # fill in your API keys
npm install
npm run dev                   # starts Postgres container + Next.js
npx prisma migrate dev --name init
npm run ingest                # seed the last 2 years (~may take a while)
```

`npm run dev` runs `docker compose up -d db` before starting Next.js. The Postgres container keeps running after you quit; restart it any time with `docker compose up -d db`.

### Environment variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `TMDB_API_KEY` | TMDB v3 API key |
| `OMDB_API_KEY` | OMDB API key |
