import { describe, it, expect } from 'vitest'
import { getEligiblePositions, isEligibleFor, isEligibleForSlot, SLOT_ACCEPTS } from '@/lib/eligibility'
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

describe('SLOT_ACCEPTS', () => {
  it('wingback slots accept the fullback and wide-mid of their side only', () => {
    expect(SLOT_ACCEPTS.LWB).toEqual(['LWB', 'LB', 'LM'])
    expect(SLOT_ACCEPTS.RWB).toEqual(['RWB', 'RB', 'RM'])
  })

  it('every non-wingback slot accepts exactly itself', () => {
    for (const [slot, accepts] of Object.entries(SLOT_ACCEPTS)) {
      if (slot === 'LWB' || slot === 'RWB') continue
      expect(accepts, slot).toEqual([slot])
    }
  })
})

describe('isEligibleForSlot', () => {
  it('a natural LB fills an LWB slot; a natural LW does not', () => {
    expect(isEligibleForSlot(mkPlayer('some-lb', 'LB'), 'LWB')).toBe(true)
    expect(isEligibleForSlot(mkPlayer('some-lw', 'LW'), 'LWB')).toBe(false)
  })

  it('a curated RM alt fills an RWB slot', () => {
    // id verified against data/altPositions.json in Step 1's node command
    expect(isEligibleForSlot(mkPlayer('arsenal-2009-10-rosicky', 'CAM'), 'RWB')).toBe(true)
  })

  it('wide-mid slots stay strict: natural LW cannot fill LM, natural LM can', () => {
    expect(isEligibleForSlot(mkPlayer('nobody-a', 'LW'), 'LM')).toBe(false)
    expect(isEligibleForSlot(mkPlayer('nobody-b', 'LM'), 'LM')).toBe(true)
  })
})
