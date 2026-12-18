import type { DraftSlot, Player } from '@/types/game'
import { isEligibleForSlot } from './eligibility'

export type PickState = 'pickable' | 'ineligible' | 'taken'

/** Ids of empty slots this player can fill. */
export function eligibleOpenSlotIds(player: Player, draftSlots: DraftSlot[]): string[] {
  return draftSlots
    .filter((s) => s.player === null && isEligibleForSlot(player, s.position))
    .map((s) => s.slotId)
}

/**
 * Where the player in `slotId` can move: an empty slot he can play, or a
 * filled slot whose player can play his position in return (a swap).
 */
export function moveTargetIds(slotId: string, draftSlots: DraftSlot[]): string[] {
  const from = draftSlots.find((s) => s.slotId === slotId)
  if (!from?.player) return []
  const mover = from.player
  return draftSlots
    .filter((s) =>
      s.slotId !== slotId &&
      isEligibleForSlot(mover, s.position) &&
      (s.player === null || isEligibleForSlot(s.player, from.position)))
    .map((s) => s.slotId)
}

/** Taken if this person (by name) is already drafted; ineligible if no open slot fits. */
export function pickState(player: Player, draftSlots: DraftSlot[]): PickState {
  if (draftSlots.some((s) => s.player?.name === player.name)) return 'taken'
  return eligibleOpenSlotIds(player, draftSlots).length > 0 ? 'pickable' : 'ineligible'
}
