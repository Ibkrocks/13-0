import { describe, it, expect } from 'vitest'
import type { DraftSlot, Player, Position } from '@/types/game'
import { pickState, eligibleOpenSlotIds } from '@/lib/draftUi'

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
