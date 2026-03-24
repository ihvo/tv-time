import Image from 'next/image'
import type { Media } from '@/lib/queries'

type Props = {
  media: Media
}

export function MediaCard({ media }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <div className="relative aspect-[2/3] rounded-md overflow-hidden bg-zinc-800">
        {media.posterUrl ? (
          <Image
            src={media.posterUrl}
            alt={media.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-zinc-600 text-xs text-center px-2">
            No poster
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-white leading-snug line-clamp-2">{media.title}</p>
        <div className="flex gap-2">
          <ScoreBadge label="🍅" score={media.rtScore} suffix="%" />
          <ScoreBadge label="Meta" score={media.metacritic} />
        </div>
      </div>
    </div>
  )
}

function ScoreBadge({
  label,
  score,
  suffix = '',
}: {
  label: string
  score: number | null
  suffix?: string
}) {
  return (
    <span className="text-xs text-zinc-400">
      {label}{' '}
      {score !== null ? (
        <span className="text-white font-medium">
          {score}
          {suffix}
        </span>
      ) : (
        <span className="text-zinc-600">—</span>
      )}
    </span>
  )
}
