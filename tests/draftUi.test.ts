import { describe, it, expect } from 'vitest'
import type { DraftSlot, Player, Position } from '@/types/game'
import { pickState, eligibleOpenSlotIds, moveTargetIds } from '@/lib/draftUi'

const player = (id: string, name: string, position: Position): Player => ({
  id, name, nationality: 'X', position, rating: 85, cl_appearances: 5, rating_source: 'fifaindex',
})
const slot = (slotId: string, position: Position, p: Player | null = null): DraftSlot => ({
  slotId, position, player: p, clubSeason: null,
})

describe('pickState', () => {
  it('marks the same person from another club-season as taken', () => {
    const drafted = player('bayern-2010-11-schweinsteiger', 'Bastian Schweinsteiger', 'CM')
    const offered = player('bayern-2012-13-schweinsteiger', 'Bastian Schweinsteiger', 'CM')
    const slots = [slot('cm1', 'CM', drafted), slot('cm2', 'CM')]
    expect(pickState(offered, slots)).toBe('taken')
  })

  it('marks a player with no open slot he can fill as ineligible', () => {
    const slots = [slot('lw', 'LW'), slot('rw', 'RW'), slot('cb1', 'CB', player('o', 'Other', 'CB'))]
    expect(pickState(player('c', 'Some Centreback', 'CB'), slots)).toBe('ineligible')
  })

  it('is pickable when an open slot fits', () => {
    expect(pickState(player('c', 'Some Centreback', 'CB'), [slot('cb1', 'CB')])).toBe('pickable')
  })
})

describe('eligibleOpenSlotIds', () => {
  // Ronaldo 2012-13: LW, alternates RW and ST
  const ronaldo = player('real-madrid-2012-13-cristiano-ronaldo', 'Cristiano Ronaldo', 'LW')

  it('returns only the open slots he can fill', () => {
    const slots = [slot('lw', 'LW'), slot('rw', 'RW'), slot('cm1', 'CM')]
    expect(eligibleOpenSlotIds(ronaldo, slots)).toEqual(['lw', 'rw'])
  })

  it('never returns a filled slot', () => {
    const slots = [slot('lw', 'LW', player('o', 'Other', 'LW')), slot('rw', 'RW')]
    expect(eligibleOpenSlotIds(ronaldo, slots)).toEqual(['rw'])
  })
})

describe('moveTargetIds', () => {
  // Messi 2010-11: RW, alternates CAM and ST
  const messi = player('barcelona-2010-11-messi', 'Lionel Messi', 'RW')

  it('lets a placed player move to an empty slot he can play', () => {
    const slots = [slot('rw', 'RW', messi), slot('cam', 'CAM'), slot('cb1', 'CB')]
    expect(moveTargetIds('rw', slots)).toEqual(['cam'])
  })

  it('offers a swap only when both players can play the other slot', () => {
    const st = player('st-guy', 'Some Striker', 'ST')
    const cb = player('cb-guy', 'Some Centreback', 'CB')
    const slots = [slot('rw', 'RW', messi), slot('st', 'ST', st), slot('cb1', 'CB', cb)]
    // Messi can play ST, but the striker can't play RW, so no swap
    expect(moveTargetIds('rw', slots)).toEqual([])
  })

  it('swaps when each can play the other position', () => {
    const muller = player('bayern-2010-11-mueller', 'Thomas Muller', 'RW') // RW, alts CAM/ST/RM
    const slots = [slot('rw', 'RW', messi), slot('cam', 'CAM', muller)]
    expect(moveTargetIds('rw', slots)).toEqual(['cam'])
  })

  it('returns nothing for an empty slot', () => {
    expect(moveTargetIds('cam', [slot('cam', 'CAM')])).toEqual([])
  })
})
