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
