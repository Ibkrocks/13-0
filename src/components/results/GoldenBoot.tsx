'use client'
import type { DraftSlot, PlayerSeasonStats } from '@/types/game'
import { cardFace } from '@/lib/cardFace'
import FutCard from '@/components/card/FutCard'

/** Your top three scorers as cards. */
export default function GoldenBoot({ stats, draftSlots }: { stats: PlayerSeasonStats[]; draftSlots: DraftSlot[] }) {
  const top = stats.filter((s) => s.goals > 0).slice(0, 3)
  if (top.length === 0) return null

  return (
    <div>
      <p className="gf-h">Golden Boot</p>
      <div className="boot">
        {top.map((s, i) => {
          const slot = draftSlots.find((d) => d.player?.id === s.playerId)
          return (
            <div key={s.playerId} className="boot-item">
              <span className="boot-rank">#{i + 1}</span>
              {slot?.player && slot.clubSeason && <FutCard face={cardFace(slot.player, slot.clubSeason)} size="pitch" />}
              <span className="boot-goals">{s.goals} {s.goals === 1 ? 'goal' : 'goals'}</span>
              <span className="gf-row-sub">{s.assists} {s.assists === 1 ? 'assist' : 'assists'}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
