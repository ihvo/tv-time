import { getShows } from '@/lib/queries'
import { MonthGroup } from '@/components/MonthGroup'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'TV Shows — TV Time' }

export default async function ShowsPage() {
  const groups = await getShows()

  return (
    <div className="flex flex-col gap-10">
      {groups.length === 0 ? (
        <p className="text-zinc-500 text-sm">No TV shows yet. Run the ingestion script to populate the catalog.</p>
      ) : (
        groups.map((group) => <MonthGroup key={group.label} group={group} />)
      )}
    </div>
  )
}
