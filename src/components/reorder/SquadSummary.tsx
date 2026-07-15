'use client'
import { useGameStore } from '@/store/gameStore'
import { POSITION_GROUPS } from '@/lib/positionUtils'

function avg(ratings: number[]): number {
  if (!ratings.length) return 0
  return Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length)
}

export default function SquadSummary() {
  const { draftSlots, selectedFormation } = useGameStore()

  const filled = draftSlots.filter((s) => s.player !== null)
  const players = filled.map((s) => s.player!)

  const byGroup = {
    DEF: filled.filter((s) => POSITION_GROUPS[s.position] === 'DEF').map((s) => s.player!.rating),
    MID: filled.filter((s) => POSITION_GROUPS[s.position] === 'MID').map((s) => s.player!.rating),
    ATT: filled.filter((s) => POSITION_GROUPS[s.position] === 'ATT').map((s) => s.player!.rating),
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
