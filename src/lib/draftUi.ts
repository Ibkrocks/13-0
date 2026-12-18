import type { DraftSlot, Player } from '@/types/game'
import { isEligibleForSlot } from './eligibility'

export type PickState = 'pickable' | 'ineligible' | 'taken'

/** Ids of empty slots this player can fill. */
export function eligibleOpenSlotIds(player: Player, draftSlots: DraftSlot[]): string[] {
  return draftSlots
    .filter((s) => s.player === null && isEligibleForSlot(player, s.position))
    .map((s) => s.slotId)
}

/** Taken if this person (by name) is already drafted; ineligible if no open slot fits. */
export function pickState(player: Player, draftSlots: DraftSlot[]): PickState {
  if (draftSlots.some((s) => s.player?.name === player.name)) return 'taken'
  return eligibleOpenSlotIds(player, draftSlots).length > 0 ? 'pickable' : 'ineligible'
}
