import type { DraftSlot, FormationDefinition } from '@/types/game'
import { cardFace } from '@/lib/cardFace'
import Pitch, { PitchSlot } from '@/components/pitch/Pitch'
import FutCard from '@/components/card/FutCard'
import EmptySlot from '@/components/card/EmptySlot'

type Props = {
  formation: FormationDefinition
  draftSlots: DraftSlot[]
  glowingSlotIds: string[]
  onPlace: (slotId: string) => void
}

/** Your XI so far: a card for each filled slot, an outline for each open one. */
export default function DraftPitch({ formation, draftSlots, glowingSlotIds, onPlace }: Props) {
  return (
    <Pitch className="draft-pitch">
      {formation.slots.map((s) => {
        const slot = draftSlots.find((d) => d.slotId === s.id)
        const filled = slot?.player && slot.clubSeason
        return (
          <PitchSlot key={s.id} x={s.x} y={s.y}>
            {filled ? (
              <FutCard face={cardFace(slot.player!, slot.clubSeason!)} size="pitch" />
            ) : (
              <EmptySlot position={s.position} glow={glowingSlotIds.includes(s.id)} onClick={() => onPlace(s.id)} />
            )}
          </PitchSlot>
        )
      })}
    </Pitch>
  )
}
