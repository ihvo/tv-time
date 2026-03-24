import { getMovies } from '@/lib/queries'
import { MonthGroup } from '@/components/MonthGroup'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Movies — TV Time' }

export default async function MoviesPage() {
  const groups = await getMovies()

  return (
    <div className="flex flex-col gap-10">
      {groups.length === 0 ? (
        <p className="text-zinc-500 text-sm">No movies yet. Run the ingestion script to populate the catalog.</p>
      ) : (
        groups.map((group) => <MonthGroup key={group.label} group={group} />)
      )}
    </div>
  )
}
