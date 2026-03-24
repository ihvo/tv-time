const BASE_URL = 'https://www.omdbapi.com'

function apiKey() {
  const key = process.env.OMDB_API_KEY
  if (!key) throw new Error('OMDB_API_KEY is not set')
  return key
}

type OmdbRating = {
  Source: string
  Value: string
}

type OmdbResponse = {
  Response: 'True' | 'False'
  Ratings?: OmdbRating[]
}

export type Ratings = {
  rtScore: number | null
  metacritic: number | null
}

export async function getRatings(imdbId: string): Promise<Ratings> {
  const url = new URL(BASE_URL)
  url.searchParams.set('apikey', apiKey())
  url.searchParams.set('i', imdbId)
  url.searchParams.set('tomatoes', 'true')

  const res = await fetch(url.toString())
  if (!res.ok) return { rtScore: null, metacritic: null }

  const data = (await res.json()) as OmdbResponse
  if (data.Response !== 'True' || !data.Ratings) {
    return { rtScore: null, metacritic: null }
  }

  let rtScore: number | null = null
  let metacritic: number | null = null

  for (const rating of data.Ratings) {
    if (rating.Source === 'Rotten Tomatoes') {
      const val = parseInt(rating.Value, 10)
      if (!isNaN(val)) rtScore = val
    } else if (rating.Source === 'Metacritic') {
      const val = parseInt(rating.Value, 10)
      if (!isNaN(val)) metacritic = val
    }
  }

  return { rtScore, metacritic }
}
