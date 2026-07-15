'use client'
import { useGameStore } from '@/store/gameStore'
import { POSITION_GROUPS } from '@/lib/positionUtils'

function avg(ratings: number[]): number {
  if (!ratings.length) return 0
  return Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length)
}

export default function SquadSummary() {
  const { draftSlots, selectedFormation } = useGameStore()

  const players = draftSlots.map((s) => s.player).filter(Boolean) as NonNullable<typeof draftSlots[0]['player']>[]

  const byGroup = {
    DEF: players.filter((p) => POSITION_GROUPS[p.position] === 'DEF').map((p) => p.rating),
    MID: players.filter((p) => POSITION_GROUPS[p.position] === 'MID').map((p) => p.rating),
    ATT: players.filter((p) => POSITION_GROUPS[p.position] === 'ATT').map((p) => p.rating),
  }

  const overall = avg(players.map((p) => p.rating))

  return (
    <div className="w-full flex flex-col items-center gap-2">

      {/* Formation + overall */}
      <div className="flex items-center gap-3">
        <span className="text-zinc-500 text-xs font-mono uppercase tracking-widest">
          {selectedFormation?.name}
        </span>
        <span className="text-zinc-700 text-xs">·</span>
        <span className="text-white font-bold text-sm">OVR {overall}</span>
      </div>

      {/* DEF / MID / ATT breakdown */}
      <div className="flex gap-6">
        {(['DEF', 'MID', 'ATT'] as const).map((group) => (
          <div key={group} className="flex flex-col items-center gap-0.5">
            <span className="text-zinc-600 text-[10px] uppercase tracking-widest">{group}</span>
            <span className="text-white font-bold text-base">{avg(byGroup[group]) || '—'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
