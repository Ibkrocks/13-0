'use client'
import type { DraftSlot, PlayerSeasonStats } from '@/types/game'
import { ratingColor } from '@/lib/positionUtils'

type Props = {
  draftSlots: DraftSlot[]
  formationName: string
  stats: PlayerSeasonStats[]
}

export default function XIRecap({ draftSlots, formationName, stats }: Props) {
  const statsById = new Map(stats.map((s) => [s.playerId, s]))

  return (
    <div className="w-full max-w-md">
      <p className="text-zinc-600 text-xs uppercase tracking-widest mb-2">Your XI · {formationName}</p>
      <div className="rounded-xl border border-zinc-800 divide-y divide-zinc-800/60">
        {draftSlots.map((slot) => {
          if (!slot.player) return null
          const s = statsById.get(slot.player.id)
          return (
            <div key={slot.slotId} className="flex items-center gap-3 px-4 py-2">
              <span className="text-zinc-500 text-xs font-mono w-9">{slot.position}</span>
              <span className={`text-xs font-bold w-6 text-center ${ratingColor(slot.player.rating).split(' ')[0]}`}>
                {slot.player.rating}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-semibold truncate">{slot.player.name}</p>
                <p className="text-zinc-600 text-[10px] truncate">
                  {slot.clubSeason ? `${slot.clubSeason.club} · ${slot.clubSeason.season}` : ''}
                </p>
              </div>
              <span className="text-zinc-400 text-xs font-mono whitespace-nowrap">
                {s?.goals ?? 0}G · {s?.assists ?? 0}A
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
