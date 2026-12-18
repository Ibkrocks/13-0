'use client'
import type { DraftSlot, FormationDefinition, PlayerSeasonStats } from '@/types/game'
import { cardFace } from '@/lib/cardFace'
import Pitch, { PitchSlot } from '@/components/pitch/Pitch'
import FutCard from '@/components/card/FutCard'

type Props = {
  draftSlots: DraftSlot[]
  formation: FormationDefinition
  stats: PlayerSeasonStats[]
}

/** Your XI on the pitch, each card with its simulated goals and assists. */
export default function XIRecap({ draftSlots, formation, stats }: Props) {
  const statsById = new Map(stats.map((s) => [s.playerId, s]))

  return (
    <Pitch className="gf-fill">
      {formation.slots.map((ps) => {
        const slot = draftSlots.find((d) => d.slotId === ps.id)
        if (!slot?.player || !slot.clubSeason) return null
        const s = statsById.get(slot.player.id)
        const goals = s?.goals ?? 0
        const assists = s?.assists ?? 0
        return (
          <PitchSlot key={ps.id} x={ps.x} y={ps.y}>
            <div className="gf-badge-wrap">
              <FutCard face={cardFace(slot.player, slot.clubSeason)} size="pitch" />
              <div className={`gf-badge ${goals + assists === 0 ? 'zero' : ''}`}>{goals}G · {assists}A</div>
            </div>
          </PitchSlot>
        )
      })}
    </Pitch>
  )
}
