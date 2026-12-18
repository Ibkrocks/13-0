import { describe, it, expect } from 'vitest'
import type { Player } from '@/types/game'
import { normaliseName, matchPlayers } from '../scripts/transfermarkt/match'

const player = (id: string, name: string): Player => ({
  id, name, nationality: 'X', position: 'CM', rating: 80, cl_appearances: 5, rating_source: 'fifaindex',
})
const row = (tmId: string, name: string) => ({ tmId, name })

describe('normaliseName', () => {
  it('ignores accents, punctuation, spacing and German umlaut spellings', () => {
    expect(normaliseName('Mesut Özil')).toBe(normaliseName('Mesut Ozil'))
    expect(normaliseName("Samuel Eto'o")).toBe(normaliseName('Samuel Etoo'))
    expect(normaliseName('Cristiano  Ronaldo')).toBe(normaliseName('Cristiano Ronaldo'))
    expect(normaliseName('Cristiano  Ronaldo')).not.toMatch(/ {2}/)
    expect(normaliseName('Thomas Müller')).toBe(normaliseName('Thomas Mueller'))
    expect(normaliseName('Nemanja Vidic‎')).toBe('nemanja vidic')
  })
})

describe('matchPlayers', () => {
  it('matches a short name to the one row that contains it', () => {
    const r = matchPlayers([player('a', 'Xavi')], [row('1', 'Xavi Hernández'), row('2', 'Andrés Iniesta')], {})
    expect(r.matched).toEqual([{ playerId: 'a', tmId: '1' }])
  })

  it('tells apart players who share a surname', () => {
    const r = matchPlayers([player('d', 'Diego Milito')], [row('1', 'Gabriel Milito'), row('2', 'Diego Milito')], {})
    expect(r.matched).toEqual([{ playerId: 'd', tmId: '2' }])
  })

  it('prefers an exact match over a subset match', () => {
    const r = matchPlayers([player('p', 'Pepe')], [row('1', 'Pepe'), row('2', 'Pepe Reina')], {})
    expect(r.matched).toEqual([{ playerId: 'p', tmId: '1' }])
  })

  it('leaves an ambiguous subset unmatched', () => {
    const r = matchPlayers([player('r', 'Ronaldo')], [row('1', 'Cristiano Ronaldo'), row('2', 'Ronaldo Nazário')], {})
    expect(r.matched).toEqual([])
    expect(r.unmatched).toEqual(['r'])
  })

  it('uses an override before any name rule', () => {
    const r = matchPlayers([player('x', 'Javier Hernandez')], [row('9', 'Chicharito'), row('3', 'Javier Hernández')], { x: '9' })
    expect(r.matched).toEqual([{ playerId: 'x', tmId: '9' }])
  })

  it('never gives one Transfermarkt row to two players', () => {
    const r = matchPlayers([player('a', 'Ronaldo'), player('b', 'Cristiano Ronaldo')], [row('1', 'Cristiano Ronaldo')], {})
    expect(r.matched).toEqual([{ playerId: 'b', tmId: '1' }])
    expect(r.unmatched).toEqual(['a'])
  })

  it('lists players with no candidate as unmatched', () => {
    const r = matchPlayers([player('z', 'Nobody Here')], [row('1', 'Someone Else')], {})
    expect(r.unmatched).toEqual(['z'])
  })
})
