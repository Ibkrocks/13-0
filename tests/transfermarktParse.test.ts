import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import playersData from '../data/players.json'
import type { ClubSeason } from '@/types/game'
import { parseClStats } from '../scripts/transfermarkt/parse'
import { TM_CLUBS, seasonStartYear, clStatsUrl } from '../scripts/transfermarkt/clubs'

const fixture = readFileSync(resolve(__dirname, 'fixtures/transfermarkt/cl-stats.html'), 'utf-8')

describe('parseClStats', () => {
  const rows = parseClStats(fixture)

  it('reads number, apps, goals and assists', () => {
    expect(rows.find((r) => r.name === 'Cristiano Ronaldo')).toEqual({
      tmId: '8198', name: 'Cristiano Ronaldo', number: 7, apps: 12, goals: 12, assists: 1,
    })
  })

  it('treats "-" goals and assists as zero', () => {
    const gk = rows.find((r) => r.name === 'Iker Casillas')!
    expect(gk).toMatchObject({ number: 1, apps: 5, goals: 0, assists: 0 })
  })

  it('treats a "-" shirt number as unknown and an unused player as 0 apps', () => {
    const p = rows.find((r) => r.name === 'Squad Player')!
    expect(p).toMatchObject({ number: null, apps: 0, goals: 0, assists: 0 })
  })

  it('every row has a Transfermarkt id and no nested-table duplicates', () => {
    expect(rows).toHaveLength(3)
    for (const r of rows) expect(r.tmId).toMatch(/^\d+$/)
  })
})

describe('Transfermarkt club ids and urls', () => {
  it('seasonStartYear', () => {
    expect(seasonStartYear('2009-10')).toBe(2009)
  })

  it('clStatsUrl filters to the Champions League for the season', () => {
    expect(clStatsUrl('Real Madrid', '2012-13')).toBe(
      'https://www.transfermarkt.com/real-madrid/leistungsdaten/verein/418/reldata/CL%262012/plus/1'
    )
  })

  it('has an id for every club in the dataset', () => {
    for (const cs of playersData as ClubSeason[]) expect(TM_CLUBS[cs.club], cs.club).toBeDefined()
  })
})
