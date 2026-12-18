import { describe, it, expect } from 'vitest'
import playersData from '../data/players.json'
import type { ClubSeason, Player } from '@/types/game'

const clubs = playersData as ClubSeason[]
const allPlayers = clubs.flatMap((cs) => cs.players.map((p) => ({ cs, p })))

describe('player season stats', () => {
  it('squad numbers are 1-99 integers when present', () => {
    for (const { p } of allPlayers) {
      if (p.squad_number === undefined) continue
      expect(Number.isInteger(p.squad_number), p.id).toBe(true)
      expect(p.squad_number, p.id).toBeGreaterThanOrEqual(1)
      expect(p.squad_number, p.id).toBeLessThanOrEqual(99)
    }
  })

  it('goals and assists are non-negative integers when present', () => {
    for (const { p } of allPlayers) {
      for (const v of [p.cl_goals, p.cl_assists]) {
        if (v === undefined) continue
        expect(Number.isInteger(v), p.id).toBe(true)
        expect(v, p.id).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('no two players share a squad number at the same club-season', () => {
    for (const cs of clubs) {
      const seen = new Map<number, string>()
      for (const p of cs.players) {
        if (p.squad_number === undefined) continue
        const other = seen.get(p.squad_number)
        expect(other, `${cs.club} ${cs.season}: #${p.squad_number} ${other} / ${p.name}`).toBeUndefined()
        seen.set(p.squad_number, p.name)
      }
    }
  })

  it('no goals or assists without an appearance', () => {
    for (const { p } of allPlayers) {
      if ((p.cl_goals ?? 0) > 0 || (p.cl_assists ?? 0) > 0) {
        expect(p.cl_appearances, p.id).toBeGreaterThanOrEqual(1)
      }
    }
  })

  it('Player type accepts the optional fields', () => {
    const base = allPlayers[0].p
    const p: Player = { ...base, squad_number: 7, cl_goals: 12, cl_assists: 3 }
    expect(p.squad_number).toBe(7)
    expect(p.cl_goals).toBe(12)
    expect(p.cl_assists).toBe(3)
  })
})
