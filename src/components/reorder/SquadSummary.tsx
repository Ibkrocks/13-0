'use client'
import { useGameStore } from '@/store/gameStore'
import { POSITION_GROUPS } from '@/lib/positionUtils'

function avg(ratings: number[]): number {
  if (!ratings.length) return 0
  return Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length)
}

/** Overall rating plus the DEF / MID / ATT averages of the drafted XI. */
export default function SquadSummary() {
  const { draftSlots } = useGameStore()
  const filled = draftSlots.filter((s) => s.player !== null)

  const byGroup = {
    DEF: filled.filter((s) => POSITION_GROUPS[s.position] === 'DEF').map((s) => s.player!.rating),
    MID: filled.filter((s) => POSITION_GROUPS[s.position] === 'MID').map((s) => s.player!.rating),
    ATT: filled.filter((s) => POSITION_GROUPS[s.position] === 'ATT').map((s) => s.player!.rating),
  }

  return (
    <div style={{ display: 'grid', gap: 'calc(var(--u) * 1.6)' }}>
      <div className="gf-ovr"><b>{avg(filled.map((s) => s.player!.rating))}</b><span>Team rating</span></div>
      <div className="gf-stat-tiles">
        {(['DEF', 'MID', 'ATT'] as const).map((group) => (
          <div key={group}><b>{avg(byGroup[group]) || '–'}</b><span>{group}</span></div>
        ))}
      </div>
    </div>
  )
}
