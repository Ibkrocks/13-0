import { describe, it, expect, beforeEach } from 'vitest'
import { useGameStore } from '@/store/gameStore'
import { FORMATIONS } from '@/data/formations'
import type { ClubSeason, Player } from '@/types/game'

function mkPlayer(id: string, position: Player['position'], rating = 85): Player {
  return { id, name: id, nationality: 'XX', position, rating, cl_appearances: 5, rating_source: 'estimated' }
}

const testClub: ClubSeason = {
  club: 'Test FC',
  country: 'Testland',
  season: '2020-21',
  players: [
    mkPlayer('t-gk', 'GK'),
    mkPlayer('t-cb', 'CB'),
    mkPlayer('t-st', 'ST'),
    mkPlayer('t-cm', 'CM'),
  ],
}

beforeEach(() => {
  useGameStore.getState().resetGame()
})

describe('difficulty and respins', () => {
  it('defaults to normal', () => {
    expect(useGameStore.getState().difficulty).toBe('normal')
  })

  it('locks in the respin budget when formation is selected', () => {
    useGameStore.getState().setDifficulty('hard')
    useGameStore.getState().selectFormation('4-3-3 Flat')
    expect(useGameStore.getState().respinsLeft).toBe(0)

    useGameStore.getState().resetGame()
    useGameStore.getState().setDifficulty('easy')
    useGameStore.getState().selectFormation('4-3-3 Flat')
    expect(useGameStore.getState().respinsLeft).toBe(Infinity)
  })

  it('spendRespin decrements a finite budget and clears the spin', () => {
    useGameStore.getState().setDifficulty('normal')
    useGameStore.getState().selectFormation('4-3-3 Flat')
    useGameStore.getState().setCurrentSpin(testClub)
    useGameStore.getState().spendRespin()
    expect(useGameStore.getState().respinsLeft).toBe(2)
    expect(useGameStore.getState().currentSpin).toBeNull()
  })

  it('spendRespin does nothing when the budget is 0', () => {
    useGameStore.getState().setDifficulty('hard')
    useGameStore.getState().selectFormation('4-3-3 Flat')
    useGameStore.getState().setCurrentSpin(testClub)
    useGameStore.getState().spendRespin()
    expect(useGameStore.getState().respinsLeft).toBe(0)
    expect(useGameStore.getState().currentSpin).not.toBeNull()
  })

  it('clearSpin clears without touching the budget', () => {
    useGameStore.getState().selectFormation('4-3-3 Flat')
    useGameStore.getState().setCurrentSpin(testClub)
    useGameStore.getState().clearSpin()
    expect(useGameStore.getState().respinsLeft).toBe(3)
    expect(useGameStore.getState().currentSpin).toBeNull()
  })
})

describe('draftPlayerToSlot', () => {
  it('places an eligible player into the chosen empty slot', () => {
    useGameStore.getState().selectFormation('4-3-3 Flat')
    useGameStore.getState().setCurrentSpin(testClub)
    const gkSlot = useGameStore.getState().draftSlots.find((s) => s.position === 'GK')!
    useGameStore.getState().draftPlayerToSlot('t-gk', gkSlot.slotId)

    const slot = useGameStore.getState().draftSlots.find((s) => s.slotId === gkSlot.slotId)!
    expect(slot.player?.id).toBe('t-gk')
    expect(useGameStore.getState().currentSpin).toBeNull()
  })

  it('rejects an ineligible placement (ST into CB slot)', () => {
    useGameStore.getState().selectFormation('4-3-3 Flat')
    useGameStore.getState().setCurrentSpin(testClub)
    const cbSlot = useGameStore.getState().draftSlots.find((s) => s.position === 'CB')!
    useGameStore.getState().draftPlayerToSlot('t-st', cbSlot.slotId)

    const slot = useGameStore.getState().draftSlots.find((s) => s.slotId === cbSlot.slotId)!
    expect(slot.player).toBeNull()
    // spin is NOT consumed by a rejected placement
    expect(useGameStore.getState().currentSpin).not.toBeNull()
  })

  it('rejects placement into an occupied slot', () => {
    useGameStore.getState().selectFormation('4-3-3 Flat')
    useGameStore.getState().setCurrentSpin(testClub)
    const gkSlot = useGameStore.getState().draftSlots.find((s) => s.position === 'GK')!
    useGameStore.getState().draftPlayerToSlot('t-gk', gkSlot.slotId)

    useGameStore.getState().setCurrentSpin(testClub)
    useGameStore.getState().draftPlayerToSlot('t-gk', gkSlot.slotId)
    // still the first placement, second was a no-op (also a duplicate player)
    const filled = useGameStore.getState().draftSlots.filter((s) => s.player !== null)
    expect(filled).toHaveLength(1)
  })

  it('rejects the same person from a different club-season (same name, different id)', () => {
    useGameStore.getState().selectFormation('4-3-3 Flat')
    const slots = useGameStore.getState().draftSlots
    const cmSlots = slots.filter((s) => s.position === 'CM')
    expect(cmSlots.length).toBeGreaterThanOrEqual(2)

    const schweini2012: Player = { ...mkPlayer('bayern-2012-13-schweinsteiger', 'CM'), name: 'Bastian Schweinsteiger' }
    const schweini2013: Player = { ...mkPlayer('bayern-2013-14-schweinsteiger', 'CM'), name: 'Bastian Schweinsteiger' }

    useGameStore.getState().setCurrentSpin({ ...testClub, season: '2012-13', players: [schweini2012] })
    useGameStore.getState().draftPlayerToSlot(schweini2012.id, cmSlots[0].slotId)

    useGameStore.getState().setCurrentSpin({ ...testClub, season: '2013-14', players: [schweini2013] })
    useGameStore.getState().draftPlayerToSlot(schweini2013.id, cmSlots[1].slotId)

    const filled = useGameStore.getState().draftSlots.filter((s) => s.player !== null)
    expect(filled).toHaveLength(1)
    expect(filled[0].player?.id).toBe('bayern-2012-13-schweinsteiger')
  })

  it('advances to reordering when the 11th slot fills', () => {
    useGameStore.getState().selectFormation('4-3-3 Flat')
    const slots = useGameStore.getState().draftSlots
    // fill all slots with matching-position players via separate spins
    for (const slot of slots) {
      const club: ClubSeason = {
        ...testClub,
        players: [mkPlayer(`fill-${slot.slotId}`, slot.position)],
      }
      useGameStore.getState().setCurrentSpin(club)
      useGameStore.getState().draftPlayerToSlot(`fill-${slot.slotId}`, slot.slotId)
    }
    expect(useGameStore.getState().phase).toBe('reordering')
  })
})

describe('swapPositions eligibility guard', () => {
  it('blocks swaps that would put a player in a position he cannot play', () => {
    useGameStore.getState().selectFormation('4-3-3 Flat')
    const slots = useGameStore.getState().draftSlots
    const gkSlot = slots.find((s) => s.position === 'GK')!
    const stSlot = slots.find((s) => s.position === 'ST')!

    useGameStore.getState().setCurrentSpin(testClub)
    useGameStore.getState().draftPlayerToSlot('t-gk', gkSlot.slotId)
    useGameStore.getState().setCurrentSpin(testClub)
    useGameStore.getState().draftPlayerToSlot('t-st', stSlot.slotId)

    useGameStore.getState().swapPositions(gkSlot.slotId, stSlot.slotId)
    const after = useGameStore.getState().draftSlots
    expect(after.find((s) => s.slotId === gkSlot.slotId)!.player?.id).toBe('t-gk')
    expect(after.find((s) => s.slotId === stSlot.slotId)!.player?.id).toBe('t-st')
  })
})

describe('wingback slots', () => {
  it('3-4-3 and 3-5-2 expose LWB/RWB slots', () => {
    useGameStore.getState().selectFormation('3-4-3')
    let slots = useGameStore.getState().draftSlots
    expect(slots.filter((s) => s.position === 'LWB')).toHaveLength(1)
    expect(slots.filter((s) => s.position === 'RWB')).toHaveLength(1)

    useGameStore.getState().resetGame()
    useGameStore.getState().selectFormation('3-5-2')
    slots = useGameStore.getState().draftSlots
    expect(slots.filter((s) => s.position === 'LWB')).toHaveLength(1)
    expect(slots.filter((s) => s.position === 'RWB')).toHaveLength(1)
  })

  it('drafts a natural LB into the LWB slot', () => {
    useGameStore.getState().selectFormation('3-4-3')
    const lwb = useGameStore.getState().draftSlots.find((s) => s.position === 'LWB')!
    useGameStore.getState().setCurrentSpin({ ...testClub, players: [mkPlayer('t-lb2', 'LB')] })
    useGameStore.getState().draftPlayerToSlot('t-lb2', lwb.slotId)
    const after = useGameStore.getState().draftSlots.find((s) => s.slotId === lwb.slotId)!
    expect(after.player?.id).toBe('t-lb2')
  })

  it('rejects a natural LW from the LWB slot', () => {
    useGameStore.getState().selectFormation('3-4-3')
    const lwb = useGameStore.getState().draftSlots.find((s) => s.position === 'LWB')!
    useGameStore.getState().setCurrentSpin({ ...testClub, players: [mkPlayer('t-lw2', 'LW')] })
    useGameStore.getState().draftPlayerToSlot('t-lw2', lwb.slotId)
    const after = useGameStore.getState().draftSlots.find((s) => s.slotId === lwb.slotId)!
    expect(after.player).toBeNull()
  })

  it('blocks a reorder swap that would put a CB at wingback', () => {
    useGameStore.getState().selectFormation('3-4-3')
    const slots = useGameStore.getState().draftSlots
    const lwb = slots.find((s) => s.position === 'LWB')!
    const cb = slots.find((s) => s.position === 'CB')!

    useGameStore.getState().setCurrentSpin({ ...testClub, players: [mkPlayer('t-lb3', 'LB')] })
    useGameStore.getState().draftPlayerToSlot('t-lb3', lwb.slotId)
    useGameStore.getState().setCurrentSpin({ ...testClub, players: [mkPlayer('t-cb3', 'CB')] })
    useGameStore.getState().draftPlayerToSlot('t-cb3', cb.slotId)

    useGameStore.getState().swapPositions(lwb.slotId, cb.slotId)
    const after = useGameStore.getState().draftSlots
    expect(after.find((s) => s.slotId === lwb.slotId)!.player?.id).toBe('t-lb3')
    expect(after.find((s) => s.slotId === cb.slotId)!.player?.id).toBe('t-cb3')
  })
})

describe('formation variants', () => {
  it('selectFormation builds 11 draft slots for every formation', () => {
    for (const f of FORMATIONS) {
      useGameStore.getState().resetGame()
      useGameStore.getState().selectFormation(f.name)
      expect(useGameStore.getState().draftSlots, f.name).toHaveLength(11)
      expect(useGameStore.getState().phase, f.name).toBe('drafting')
    }
  })
})
