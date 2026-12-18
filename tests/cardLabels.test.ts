import { describe, it, expect } from 'vitest'
import type { ClubSeason } from '@/types/game'
import playersData from '../data/players.json'
import { cardTier } from '@/lib/cardTier'
import { cardName } from '@/lib/cardName'
import { flagCode } from '@/lib/flags'

const seasons = playersData as ClubSeason[]
const allPlayers = seasons.flatMap((cs) => cs.players)

describe('cardTier', () => {
  it('splits at 80 and 75', () => {
    expect(cardTier(80)).toBe('gold')
    expect(cardTier(79)).toBe('silver')
    expect(cardTier(75)).toBe('silver')
    expect(cardTier(74)).toBe('bronze')
    expect(cardTier(64)).toBe('bronze')
  })

  it('gives the expected tier counts over the dataset', () => {
    const count = { gold: 0, silver: 0, bronze: 0 }
    for (const p of allPlayers) count[cardTier(p.rating)]++
    expect(count).toEqual({ gold: 457, silver: 219, bronze: 86 })
  })
})

describe('cardName', () => {
  it('uses the surname, keeping particles', () => {
    expect(cardName('Angel Di Maria')).toBe('Di Maria')
    expect(cardName('Robin van Persie')).toBe('Van Persie')
    expect(cardName('Edwin van der Sar')).toBe('Van der Sar')
    expect(cardName('Bastian Schweinsteiger')).toBe('Schweinsteiger')
  })

  it('uses overrides for known names', () => {
    expect(cardName('Cristiano Ronaldo')).toBe('Ronaldo')
    expect(cardName('John Obi Mikel')).toBe('Mikel')
    expect(cardName('Xavi')).toBe('Xavi')
  })

  it('gives every player a short, non-empty card name', () => {
    for (const p of allPlayers) {
      const n = cardName(p.name)
      expect(n.length, p.name).toBeGreaterThan(0)
      expect(n.length, `${p.name} → ${n}`).toBeLessThanOrEqual(14)
    }
  })
})

describe('flagCode', () => {
  it('maps home nations and renamed countries', () => {
    expect(flagCode('Portugal')).toBe('pt')
    expect(flagCode('England')).toBe('gb-eng')
    expect(flagCode('Scotland')).toBe('gb-sct')
    expect(flagCode('Ivory Coast')).toBe('ci')
    expect(flagCode('Atlantis')).toBeNull()
  })

  it('has a flag for every nationality in the dataset', () => {
    for (const p of allPlayers) expect(flagCode(p.nationality), p.nationality).not.toBeNull()
  })
})
