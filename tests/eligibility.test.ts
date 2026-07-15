import { describe, it, expect } from 'vitest'
import { getEligiblePositions, isEligibleFor } from '@/lib/eligibility'
import type { Player } from '@/types/game'

function mkPlayer(id: string, position: Player['position']): Player {
  return {
    id,
    name: 'Test',
    nationality: 'XX',
    position,
    rating: 80,
    cl_appearances: 5,
    rating_source: 'estimated',
  }
}

describe('getEligiblePositions', () => {
  it('returns only the natural position for an uncurated player', () => {
    const p = mkPlayer('nobody-not-in-file', 'CB')
    expect(getEligiblePositions(p)).toEqual(['CB'])
  })

  it('returns natural position first plus curated alts', () => {
    // Use a real curated id from data/altPositions.json
    const p = mkPlayer('real-madrid-2013-14-cristiano-ronaldo', 'LW')
    const elig = getEligiblePositions(p)
    expect(elig[0]).toBe('LW')
    expect(elig).toContain('RW')
    expect(elig).toContain('ST')
  })

  it('never duplicates the natural position', () => {
    const p = mkPlayer('real-madrid-2013-14-cristiano-ronaldo', 'RW')
    const elig = getEligiblePositions(p)
    expect(elig.filter((x) => x === 'RW')).toHaveLength(1)
  })
})

describe('isEligibleFor', () => {
  it('rejects positions the player never played', () => {
    const p = mkPlayer('real-madrid-2013-14-cristiano-ronaldo', 'LW')
    expect(isEligibleFor(p, 'CB')).toBe(false)
    expect(isEligibleFor(p, 'GK')).toBe(false)
  })

  it('accepts natural and curated positions', () => {
    const p = mkPlayer('real-madrid-2013-14-cristiano-ronaldo', 'LW')
    expect(isEligibleFor(p, 'LW')).toBe(true)
    expect(isEligibleFor(p, 'ST')).toBe(true)
  })
})
