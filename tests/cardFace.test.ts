import { describe, it, expect } from 'vitest'
import type { ClubSeason, Player } from '@/types/game'
import playersData from '../data/players.json'
import { CLUB_KITS, kitFor } from '@/data/kits'
import { cardFace, statLabel } from '@/lib/cardFace'

const seasons = playersData as ClubSeason[]

describe('club kits', () => {
  it('covers every club, with a goalkeeper kit that differs', () => {
    for (const club of new Set(seasons.map((s) => s.club))) {
      const kits = CLUB_KITS[club]
      expect(kits, club).toBeDefined()
      expect(kits.gk.body, club).not.toBe(kits.outfield.body)
    }
  })

  it('gives goalkeepers the gk kit', () => {
    expect(kitFor('Real Madrid', 'GK')).toBe(CLUB_KITS['Real Madrid'].gk)
    expect(kitFor('Real Madrid', 'LW').body).toBe('#fbfbf7')
  })
})

describe('cardFace', () => {
  it('builds Ronaldo 2012-13 from the data', () => {
    const cs = seasons.find((s) => s.club === 'Real Madrid' && s.season === '2012-13')!
    const ronaldo = cs.players.find((p) => p.name === 'Cristiano Ronaldo')!
    const face = cardFace(ronaldo, cs)
    expect(face).toMatchObject({ name: 'Ronaldo', tier: 'gold', number: 7, goals: 12, assists: 1, apps: 12, flagCode: 'pt' })
    expect(face.otherPositions).toEqual(['RW', 'ST'])
  })

  it('leaves unknown facts empty rather than zero', () => {
    const p: Player = { id: 'x', name: 'Test Player', nationality: 'Spain', position: 'CM', rating: 70, cl_appearances: 2, rating_source: 'estimated' }
    const face = cardFace(p, { club: 'Ajax', season: '2010-11' })
    expect(face.number).toBeNull()
    expect(face.goals).toBeNull()
    expect(face.assists).toBeNull()
    expect(face.tier).toBe('bronze')
    expect(statLabel(null)).toBe('–')
  })

  it('shows a real zero as 0', () => {
    expect(statLabel(0)).toBe('0')
  })
})
