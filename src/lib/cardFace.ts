import type { ClubSeason, Player, Position } from '@/types/game'
import { kitFor, type Kit } from '@/data/kits'
import { cardTier, type CardTier } from './cardTier'
import { cardName } from './cardName'
import { flagCode } from './flags'
import { getEligiblePositions } from './eligibility'

/** Everything a card or the detail strip shows, already worked out. */
export type CardFace = {
  tier: CardTier
  rating: number
  position: Position
  name: string
  fullName: string
  flagCode: string | null
  nationality: string
  club: string
  season: string
  kit: Kit
  number: number | null
  apps: number
  goals: number | null
  assists: number | null
  otherPositions: Position[]
}

export function cardFace(player: Player, clubSeason: Pick<ClubSeason, 'club' | 'season'>): CardFace {
  return {
    tier: cardTier(player.rating),
    rating: player.rating,
    position: player.position,
    name: cardName(player.name),
    fullName: player.name,
    flagCode: flagCode(player.nationality),
    nationality: player.nationality,
    club: clubSeason.club,
    season: clubSeason.season,
    kit: kitFor(clubSeason.club, player.position),
    number: player.squad_number ?? null,
    apps: player.cl_appearances,
    goals: player.cl_goals ?? null,
    assists: player.cl_assists ?? null,
    otherPositions: getEligiblePositions(player).filter((p) => p !== player.position).slice(0, 2),
  }
}

/** Unknown → an en dash; a real zero stays 0. */
export function statLabel(n: number | null): string {
  return n === null ? '–' : String(n)
}
