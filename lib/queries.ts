import { prisma } from './db'
import { MediaType } from '@/app/generated/prisma/client'
import type { MediaModel as Media } from '@/app/generated/prisma/models'

export type { Media }
export { MediaType }

export type MonthGroup = {
  label: string
  items: Media[]
}

export async function getMovies(): Promise<MonthGroup[]> {
  return getMediaByType(MediaType.movie)
}

export async function getShows(): Promise<MonthGroup[]> {
  return getMediaByType(MediaType.tv)
}

async function getMediaByType(type: MediaType): Promise<MonthGroup[]> {
  const items = await prisma.media.findMany({
    where: { type },
    orderBy: { releaseDate: 'desc' },
  })

  const groups = new Map<string, MonthGroup>()

  for (const item of items) {
    const date = new Date(item.releaseDate)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const label = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

    if (!groups.has(key)) {
      groups.set(key, { label, items: [] })
    }
    groups.get(key)!.items.push(item)
  }

  return Array.from(groups.values())
}
