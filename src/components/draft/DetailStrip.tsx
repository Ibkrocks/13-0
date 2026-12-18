import type { Position } from '@/types/game'
import { statLabel, type CardFace } from '@/lib/cardFace'

/** The selected player's season line, under the squad panel. */
export default function DetailStrip({ face, canFill }: { face: CardFace; canFill: Position[] }) {
  return (
    <div className="det" aria-live="polite">
      <div className="det-name">
        <span className="det-nm">
          {face.flagCode && <span className={`fi fi-${face.flagCode} det-flag`} title={face.nationality} />}
          {face.fullName}
        </span>
        <span className="det-cs">{face.club} · {face.season} Champions League</span>
      </div>
      <div className="det-stats">
        <div><b>{face.apps}</b><span>Apps</span></div>
        <div><b>{statLabel(face.goals)}</b><span>Goals</span></div>
        <div><b>{statLabel(face.assists)}</b><span>Assists</span></div>
      </div>
      <div className="det-fill">
        Can fill: {canFill.map((p, i) => <em key={`${p}-${i}`}>{p}</em>)} — tap a glowing slot
      </div>
    </div>
  )
}
