import { describe, it, expect } from 'vitest'
import { calculateTeamStrength, runSimulation } from '@/lib/simulation'
import type { DraftSlot, Player, Position } from '@/types/game'

function mkSlot(slotId: string, slotPos: Position, playerPos: Position, rating: number): DraftSlot {
  const player: Player = {
    id: slotId, name: slotId, nationality: 'XX', position: playerPos,
    rating, cl_appearances: 5, rating_source: 'estimated',
  }
  return { slotId, position: slotPos, player, clubSeason: null }
}

describe('calculateTeamStrength', () => {
  it('buckets players by the slot they occupy, not their natural position', () => {
    // Iniesta case: natural CM playing in the LW slot → counts toward attack
    const slots: DraftSlot[] = [
      mkSlot('gk', 'GK', 'GK', 80),
      mkSlot('cb1', 'CB', 'CB', 80), mkSlot('cb2', 'CB', 'CB', 80),
      mkSlot('lb', 'LB', 'LB', 80), mkSlot('rb', 'RB', 'RB', 80),
      mkSlot('cm1', 'CM', 'CM', 80), mkSlot('cm2', 'CM', 'CM', 80), mkSlot('cm3', 'CM', 'CM', 80),
      mkSlot('lw', 'LW', 'CM', 99), // natural CM occupying the LW slot
      mkSlot('rw', 'RW', 'RW', 80), mkSlot('st', 'ST', 'ST', 80),
    ]
    const s = calculateTeamStrength(slots)
    // attack = avg(99, 80, 80) ≈ 86.3 — the 99 counts as ATT because he plays LW
    expect(s.attack).toBeCloseTo((99 + 80 + 80) / 3, 1)
    // midfield = avg(80, 80, 80) = 80 — the 99 does NOT count as MID
    expect(s.midfield).toBe(80)
  })
})

describe('runSimulation', () => {
  it('produces a consistent result shape', () => {
    const slots: DraftSlot[] = [
      mkSlot('gk', 'GK', 'GK', 85),
      mkSlot('cb1', 'CB', 'CB', 85), mkSlot('cb2', 'CB', 'CB', 85),
      mkSlot('lb', 'LB', 'LB', 85), mkSlot('rb', 'RB', 'RB', 85),
      mkSlot('cm1', 'CM', 'CM', 85), mkSlot('cm2', 'CM', 'CM', 85), mkSlot('cm3', 'CM', 'CM', 85),
      mkSlot('lw', 'LW', 'LW', 85), mkSlot('rw', 'RW', 'RW', 85), mkSlot('st', 'ST', 'ST', 85),
    ]
    for (let i = 0; i < 200; i++) {
      const r = runSimulation(slots)
      const { wins, draws, losses } = r.finalRecord
      expect(wins + draws + losses).toBe(r.matches.length)
      expect([6, 8, 10, 12, 13]).toContain(r.matches.length)
      if (r.outcome === 'champion') expect(r.matches.length).toBe(13)
    }
  })
})
