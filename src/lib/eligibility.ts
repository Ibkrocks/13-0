import type { Player, Position } from '@/types/game'
import altPositionsData from '../../data/altPositions.json'

const ALT_POSITIONS = altPositionsData as Record<string, Position[]>

/**
 * A player's eligible positions = his natural position + curated career
 * alternates from data/altPositions.json. Natural position always first.
 */
export function getEligiblePositions(player: Player): Position[] {
  const alts = ALT_POSITIONS[player.id] ?? []
  return [player.position, ...alts.filter((p) => p !== player.position)]
}

export function isEligibleFor(player: Player, slotPosition: Position): boolean {
  return getEligiblePositions(player).includes(slotPosition)
}

/**
 * Which player positions a slot accepts. Every slot accepts its own
 * position; wingback slots (back-three formations) also accept the
 * fullback and wide-midfielder of their side. Wingers are deliberately
 * NOT accepted — an LWB is a defender's job.
 */
export const SLOT_ACCEPTS: Record<Position, Position[]> = {
  GK: ['GK'],
  CB: ['CB'],
  LB: ['LB'],
  RB: ['RB'],
  LWB: ['LWB', 'LB', 'LM'],
  RWB: ['RWB', 'RB', 'RM'],
  CDM: ['CDM'],
  CM: ['CM'],
  CAM: ['CAM'],
  LM: ['LM'],
  RM: ['RM'],
  LW: ['LW'],
  RW: ['RW'],
  ST: ['ST'],
}

/** True if any of the player's career positions is accepted by the slot. */
export function isEligibleForSlot(player: Player, slotPosition: Position): boolean {
  const accepted = SLOT_ACCEPTS[slotPosition]
  return getEligiblePositions(player).some((p) => accepted.includes(p))
}
