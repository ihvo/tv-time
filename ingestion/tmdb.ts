const BASE_URL = 'https://api.themoviedb.org/3'
export const POSTER_BASE_URL = 'https://image.tmdb.org/t/p/w342'

function apiKey() {
  const key = process.env.TMDB_API_KEY
  if (!key) throw new Error('TMDB_API_KEY is not set')
  return key
}

async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`)
  url.searchParams.set('api_key', apiKey())
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v)
  }
  const res = await fetch(url.toString())
  if (!res.ok) throw new Error(`TMDB ${path} → ${res.status}`)
  return res.json() as Promise<T>
}

type DiscoverResult = {
  id: number
  title?: string
  name?: string
  release_date?: string
  first_air_date?: string
  poster_path: string | null
}

type DiscoverPage = {
  page: number
  total_pages: number
  results: DiscoverResult[]
}

type MovieDetails = {
  imdb_id: string | null
}

type TVExternalIds = {
  imdb_id: string | null
}

export async function discoverMovies(page: number, since: string, until: string): Promise<DiscoverPage> {
  return get<DiscoverPage>('/discover/movie', {
    sort_by: 'release_date.desc',
    'release_date.gte': since,
    'release_date.lte': until,
    page: String(page),
  })
}

export async function discoverTVShows(page: number, since: string, until: string): Promise<DiscoverPage> {
  return get<DiscoverPage>('/discover/tv', {
    sort_by: 'first_air_date.desc',
    'first_air_date.gte': since,
    'first_air_date.lte': until,
    page: String(page),
  })
}

export async function getMovieImdbId(tmdbId: number): Promise<string | null> {
  const details = await get<MovieDetails>(`/movie/${tmdbId}`)
  return details.imdb_id
}

export async function getTVImdbId(tmdbId: number): Promise<string | null> {
  const ids = await get<TVExternalIds>(`/tv/${tmdbId}/external_ids`)
  return ids.imdb_id
}

export function extractTitleAndDate(item: DiscoverResult): { title: string; releaseDate: string } | null {
  const title = item.title ?? item.name
  const releaseDate = item.release_date ?? item.first_air_date
  if (!title || !releaseDate) return null
  return { title, releaseDate }
}

export function posterUrl(path: string | null): string | null {
  return path ? `${POSTER_BASE_URL}${path}` : null
}
