import playersData from '../../data/players.json'
import type { ClubSeason } from '@/types/game'

const ALL_CLUB_SEASONS: ClubSeason[] = playersData as ClubSeason[]

/**
 * Returns a random ClubSeason.
 * Pass alreadySpun to avoid repeating the same club-season
 * (optional — repeats are allowed but we try to avoid back-to-back duplicates).
 */
export function getRandomClubSeason(lastSpunId?: string): ClubSeason {
  const pool = lastSpunId
    ? ALL_CLUB_SEASONS.filter(
        (cs) => `${cs.club}-${cs.season}` !== lastSpunId
      )
    : ALL_CLUB_SEASONS

  const idx = Math.floor(Math.random() * pool.length)
  return pool[idx]
}

export function getAllClubSeasonLabels(): string[] {
  return ALL_CLUB_SEASONS.map((cs) => `${cs.club} · ${cs.season}`)
}

export { ALL_CLUB_SEASONS }
