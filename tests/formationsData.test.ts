import { describe, it, expect } from 'vitest'
import { FORMATIONS, FORMATION_FAMILIES, getFormation } from '@/data/formations'
import { isEligibleForSlot } from '@/lib/eligibility'
import type { ClubSeason } from '@/types/game'
import playersData from '../data/players.json'

const allPlayers = (playersData as ClubSeason[]).flatMap((cs) => cs.players)

describe('formations data', () => {
  it('has 12 uniquely named formations', () => {
    expect(FORMATIONS).toHaveLength(12)
    expect(new Set(FORMATIONS.map((f) => f.name)).size).toBe(12)
  })

  it('every formation has 11 slots with unique ids and exactly one GK', () => {
    for (const f of FORMATIONS) {
      expect(f.slots, f.name).toHaveLength(11)
      expect(new Set(f.slots.map((s) => s.id)).size, f.name).toBe(11)
      expect(f.slots.filter((s) => s.position === 'GK'), f.name).toHaveLength(1)
    }
  })

  it('groups into 7 families, each with exactly one default', () => {
    expect(FORMATION_FAMILIES).toHaveLength(7)
    expect(FORMATION_FAMILIES.map((fam) => fam.family)).toEqual([
      '4-3-3', '4-2-3-1', '4-1-2-1-2', '3-4-3', '3-5-2', '4-5-1', '4-4-2',
    ])
    for (const fam of FORMATION_FAMILIES) {
      expect(fam.variants.filter((v) => v.isDefault), fam.family).toHaveLength(1)
      expect(fam.default.isDefault, fam.family).toBe(true)
      for (const v of fam.variants) expect(v.family, v.name).toBe(fam.family)
    }
  })

  it('every slot of every formation is draftable from the dataset', () => {
    for (const f of FORMATIONS) {
      for (const slot of f.slots) {
        const someone = allPlayers.some((p) => isEligibleForSlot(p, slot.position))
        expect(someone, `${f.name} ${slot.id} (${slot.position})`).toBe(true)
      }
    }
  })

  it('renamed formations resolve and old bare names do not', () => {
    expect(getFormation('4-3-3 Flat')?.slots).toHaveLength(11)
    expect(getFormation('4-2-3-1 Wide')?.slots).toHaveLength(11)
    expect(getFormation('4-1-2-1-2 Narrow')?.slots).toHaveLength(11)
    expect(getFormation('4-4-2 Flat')?.slots).toHaveLength(11)
    expect(getFormation('4-3-3')).toBeUndefined()
    expect(getFormation('4-2-3-1')).toBeUndefined()
    expect(getFormation('3-4-3')?.slots).toHaveLength(11) // bare name kept
  })
})
