import 'dotenv/config'
import { prisma } from '../lib/db'
import { MediaType } from '../app/generated/prisma/client'
import {
  discoverMovies,
  discoverTVShows,
  getMovieImdbId,
  getTVImdbId,
  extractTitleAndDate,
  posterUrl,
} from './tmdb'
import { getRatings } from './omdb'

const LOOKBACK_YEARS = 2

function dateRange(): { since: string; until: string } {
  const until = new Date()
  const since = new Date()
  since.setFullYear(since.getFullYear() - LOOKBACK_YEARS)
  return {
    since: since.toISOString().split('T')[0],
    until: until.toISOString().split('T')[0],
  }
}

/** Small delay to be polite to APIs */
function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

type IngestItem = {
  tmdbId: number
  type: MediaType
  title: string
  releaseDate: string
  posterUrl: string | null
}

async function paginateTMDB(
  type: MediaType,
  since: string,
  until: string,
): Promise<IngestItem[]> {
  const items: IngestItem[] = []
  let page = 1

  while (true) {
    const data =
      type === MediaType.movie
        ? await discoverMovies(page, since, until)
        : await discoverTVShows(page, since, until)

    for (const result of data.results) {
      const extracted = extractTitleAndDate(result)
      if (!extracted) continue
      items.push({
        tmdbId: result.id,
        type,
        title: extracted.title,
        releaseDate: extracted.releaseDate,
        posterUrl: posterUrl(result.poster_path),
      })
    }

    console.log(`  page ${page}/${data.total_pages} (${items.length} total)`)
    if (page >= data.total_pages) break
    page++
    await sleep(100)
  }

  return items
}

async function ingestMedia(items: IngestItem[], getImdbId: (id: number) => Promise<string | null>) {
  for (let i = 0; i < items.length; i++) {
    const item = items[i]

    // Check if already ingested with ratings
    const existing = await prisma.media.findUnique({
      where: { tmdbId_type: { tmdbId: item.tmdbId, type: item.type } },
    })

    if (existing?.rtScore !== null && existing?.metacritic !== null) {
      continue // already have full data
    }

    const imdbId = await getImdbId(item.tmdbId)
    const ratings = imdbId ? await getRatings(imdbId) : { rtScore: null, metacritic: null }

    await prisma.media.upsert({
      where: { tmdbId_type: { tmdbId: item.tmdbId, type: item.type } },
      create: {
        tmdbId: item.tmdbId,
        imdbId: imdbId ?? undefined,
        type: item.type,
        title: item.title,
        releaseDate: new Date(item.releaseDate),
        posterUrl: item.posterUrl,
        rtScore: ratings.rtScore,
        metacritic: ratings.metacritic,
      },
      update: {
        imdbId: imdbId ?? undefined,
        title: item.title,
        posterUrl: item.posterUrl,
        rtScore: ratings.rtScore ?? undefined,
        metacritic: ratings.metacritic ?? undefined,
      },
    })

    if (i % 10 === 0) {
      console.log(`  [${i + 1}/${items.length}] ${item.title}`)
    }
    await sleep(100) // respect OMDB rate limit
  }
}

async function main() {
  const { since, until } = dateRange()
  console.log(`Ingesting media from ${since} to ${until}`)

  console.log('\n→ Fetching movies from TMDB...')
  const movies = await paginateTMDB(MediaType.movie, since, until)
  console.log(`  Found ${movies.length} movies`)

  console.log('\n→ Fetching TV shows from TMDB...')
  const shows = await paginateTMDB(MediaType.tv, since, until)
  console.log(`  Found ${shows.length} TV shows`)

  console.log('\n→ Ingesting movies...')
  await ingestMedia(movies, getMovieImdbId)

  console.log('\n→ Ingesting TV shows...')
  await ingestMedia(shows, getTVImdbId)

  console.log('\nDone.')
  await prisma.$disconnect()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
