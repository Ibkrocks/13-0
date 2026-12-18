import type { DraftSlot, FormationDefinition } from '@/types/game'
import { cardFace } from '@/lib/cardFace'
import Pitch, { PitchSlot } from '@/components/pitch/Pitch'
import FutCard from '@/components/card/FutCard'
import EmptySlot from '@/components/card/EmptySlot'

type Props = {
  formation: FormationDefinition
  draftSlots: DraftSlot[]
  glowingSlotIds: string[]
  movingSlotId: string | null
  onSlotTap: (slotId: string) => void
}

/**
 * Your XI so far: a card for each filled slot, an outline for each open one.
 * Tap a placed card to move him; glowing slots and cards are where he can go.
 */
export default function DraftPitch({ formation, draftSlots, glowingSlotIds, movingSlotId, onSlotTap }: Props) {
  return (
    <Pitch className="gf-fill gf-draft">
      {formation.slots.map((s) => {
        const slot = draftSlots.find((d) => d.slotId === s.id)
        const glow = glowingSlotIds.includes(s.id)
        return (
          <PitchSlot key={s.id} x={s.x} y={s.y}>
            {slot?.player && slot.clubSeason ? (
              <FutCard
                face={cardFace(slot.player, slot.clubSeason)}
                size="pitch"
                state={s.id === movingSlotId ? 'selected' : 'normal'}
                glow={glow}
                onClick={() => onSlotTap(s.id)}
                label={
                  s.id === movingSlotId ? `${slot.player.name}, selected to move. Tap again to cancel`
                    : glow ? `Swap with ${slot.player.name} at ${s.position}`
                      : `Move ${slot.player.name}`
                }
              />
            ) : (
              <EmptySlot position={s.position} glow={glow} onClick={() => onSlotTap(s.id)} />
            )}
          </PitchSlot>
        )
      })}
    </Pitch>
  )
}
