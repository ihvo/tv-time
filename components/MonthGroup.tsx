import { MediaCard } from './MediaCard'
import type { MonthGroup } from '@/lib/queries'

type Props = {
  group: MonthGroup
}

export function MonthGroup({ group }: Props) {
  return (
    <section>
      <h2 className="text-zinc-500 text-sm font-semibold uppercase tracking-widest mb-4 pb-2 border-b border-zinc-800">
        {group.label}
      </h2>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4">
        {group.items.map((item) => (
          <MediaCard key={item.id} media={item} />
        ))}
      </div>
    </section>
  )
}
