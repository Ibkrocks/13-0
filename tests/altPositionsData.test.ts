import { describe, it, expect } from 'vitest'
import altPositions from '../data/altPositions.json'
import playersData from '../data/players.json'
import type { ClubSeason, Position } from '@/types/game'

const VALID_POSITIONS: Position[] = [
  'GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST',
]
const OUTFIELD = VALID_POSITIONS.filter((p) => p !== 'GK')

const clubs = playersData as ClubSeason[]
const playerById = new Map(clubs.flatMap((cs) => cs.players.map((p) => [p.id, p])))
const entries = Object.entries(altPositions as Record<string, string[]>)

describe('altPositions.json data quality', () => {
  it('every key is a real player id', () => {
    const unknown = entries.filter(([id]) => !playerById.has(id)).map(([id]) => id)
    expect(unknown).toEqual([])
  })

  it('every value is a non-empty list of 1-3 valid positions', () => {
    for (const [id, alts] of entries) {
      expect(alts.length, id).toBeGreaterThanOrEqual(1)
      expect(alts.length, id).toBeLessThanOrEqual(3)
      for (const pos of alts) expect(VALID_POSITIONS, `${id}: ${pos}`).toContain(pos)
    }
  })

  it('no alt duplicates the natural position and no duplicate alts', () => {
    for (const [id, alts] of entries) {
      const natural = playerById.get(id)!.position
      expect(alts, id).not.toContain(natural)
      expect(new Set(alts).size, id).toBe(alts.length)
    }
  })

  it('GK never crosses to outfield and vice versa', () => {
    for (const [id, alts] of entries) {
      const natural = playerById.get(id)!.position
      if (natural === 'GK') expect(alts, id).toEqual([])
      else for (const pos of alts) expect(OUTFIELD, id).toContain(pos)
    }
  })

  it('has meaningful coverage (at least 80 curated players)', () => {
    expect(entries.length).toBeGreaterThanOrEqual(80)
  })
})

describe('wide-mid coverage (LM/RM)', () => {
  const eligibleFor = (p: { id: string; position: string }, pos: string) =>
    p.position === pos ||
    ((altPositions as Record<string, string[]>)[p.id] ?? []).includes(pos)

  it('has at least 90 LM-eligible and 90 RM-eligible players', () => {
    const all = clubs.flatMap((cs) => cs.players)
    expect(all.filter((p) => eligibleFor(p, 'LM')).length).toBeGreaterThanOrEqual(90)
    expect(all.filter((p) => eligibleFor(p, 'RM')).length).toBeGreaterThanOrEqual(90)
  })

  it('leaves at most 6 club-seasons without an LM- or RM-eligible player', () => {
    const lacking = (pos: string) =>
      clubs.filter((cs) => !cs.players.some((p) => eligibleFor(p, pos))).length
    expect(lacking('LM')).toBeLessThanOrEqual(6)
    expect(lacking('RM')).toBeLessThanOrEqual(6)
  })
})
