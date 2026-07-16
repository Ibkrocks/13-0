import { describe, it, expect } from 'vitest'
import { attributeGoals } from '@/lib/attribution'
import type { DraftSlot, Player, Position } from '@/types/game'

function mkSlot(slotId: string, slotPos: Position, rating = 85): DraftSlot {
  const player: Player = {
    id: `p-${slotId}`, name: `P ${slotId}`, nationality: 'XX', position: slotPos,
    rating, cl_appearances: 5, rating_source: 'estimated',
  }
  return { slotId, position: slotPos, player, clubSeason: null }
}

const XI: DraftSlot[] = [
  mkSlot('gk', 'GK'),
  mkSlot('lb', 'LB'), mkSlot('cb1', 'CB'), mkSlot('cb2', 'CB'), mkSlot('rb', 'RB'),
  mkSlot('cm1', 'CM'), mkSlot('cm2', 'CM'), mkSlot('cam', 'CAM'),
  mkSlot('lw', 'LW'), mkSlot('st', 'ST'), mkSlot('rw', 'RW'),
]

describe('attributeGoals', () => {
  it('returns exactly goalCount goals, zero-goal matches return []', () => {
    expect(attributeGoals(XI, 0)).toEqual([])
    expect(attributeGoals(XI, 4)).toHaveLength(4)
  })

  it('never credits the goalkeeper with a goal and never self-assists', () => {
    for (let i = 0; i < 500; i++) {
      for (const g of attributeGoals(XI, 3)) {
        expect(g.scorerId).not.toBe('p-gk')
        if (g.assistId !== null) expect(g.assistId).not.toBe(g.scorerId)
      }
    }
  })

  it('weights attackers far above defenders', () => {
    const counts: Record<string, number> = {}
    for (let i = 0; i < 2000; i++) {
      for (const g of attributeGoals(XI, 3)) counts[g.scorerId] = (counts[g.scorerId] ?? 0) + 1
    }
    const att = ['p-lw', 'p-st', 'p-rw'].reduce((s, id) => s + (counts[id] ?? 0), 0)
    const def = ['p-lb', 'p-cb1', 'p-cb2', 'p-rb'].reduce((s, id) => s + (counts[id] ?? 0), 0)
    expect(att).toBeGreaterThan(def * 3)
  })

  it('gives roughly 70% of goals an assist', () => {
    let assisted = 0
    let total = 0
    for (let i = 0; i < 2000; i++) {
      for (const g of attributeGoals(XI, 3)) {
        total++
        if (g.assistId !== null) assisted++
      }
    }
    const rate = assisted / total
    expect(rate).toBeGreaterThan(0.6)
    expect(rate).toBeLessThan(0.8)
  })
})
