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

describe('group table', () => {
  const XI: DraftSlot[] = [
    mkSlot('gk', 'GK', 'GK', 85),
    mkSlot('cb1', 'CB', 'CB', 85), mkSlot('cb2', 'CB', 'CB', 85),
    mkSlot('lb', 'LB', 'LB', 85), mkSlot('rb', 'RB', 'RB', 85),
    mkSlot('cm1', 'CM', 'CM', 85), mkSlot('cm2', 'CM', 'CM', 85), mkSlot('cm3', 'CM', 'CM', 85),
    mkSlot('lw', 'LW', 'LW', 85), mkSlot('rw', 'RW', 'RW', 85), mkSlot('st', 'ST', 'ST', 85),
  ]

  it('is internally consistent and drives qualification', () => {
    for (let i = 0; i < 300; i++) {
      const r = runSimulation(XI)
      const t = r.groupTable

      expect(t).toHaveLength(4)
      expect(t.filter((row) => row.isYou)).toHaveLength(1)
      for (const row of t) {
        expect(row.played).toBe(6)
        expect(row.won + row.drawn + row.lost).toBe(6)
        expect(row.points).toBe(row.won * 3 + row.drawn)
        expect(row.goalDifference).toBe(row.goalsFor - row.goalsAgainst)
      }
      // 12 matches: goals scored across the group equal goals conceded
      const gf = t.reduce((s, row) => s + row.goalsFor, 0)
      const ga = t.reduce((s, row) => s + row.goalsAgainst, 0)
      expect(gf).toBe(ga)
      // sorted by pts, gd, gf, rating
      for (let k = 0; k < 3; k++) {
        const a = t[k], b = t[k + 1]
        const cmp =
          b.points - a.points || b.goalDifference - a.goalDifference ||
          b.goalsFor - a.goalsFor || b.rating - a.rating
        expect(cmp).toBeLessThanOrEqual(0)
      }

      // your row mirrors your six group MatchResults
      const groupMatches = r.matches.filter((m) => m.stage.startsWith('group'))
      expect(groupMatches).toHaveLength(6)
      const you = t.find((row) => row.isYou)!
      expect(you.goalsFor).toBe(groupMatches.reduce((s, m) => s + m.yourGoals, 0))
      expect(you.goalsAgainst).toBe(groupMatches.reduce((s, m) => s + m.opponentGoals, 0))
      expect(you.won).toBe(groupMatches.filter((m) => m.yourGoals > m.opponentGoals).length)

      // top-2 rule ⇔ outcome
      const position = t.findIndex((row) => row.isYou)
      if (r.outcome === 'group_exit') {
        expect(position).toBeGreaterThan(1)
        expect(r.matches).toHaveLength(6)
      } else {
        expect(position).toBeLessThanOrEqual(1)
        expect(r.matches.length).toBeGreaterThan(6)
      }
    }
  })
})

describe('goal attribution in simulation', () => {
  const XI: DraftSlot[] = [
    mkSlot('gk', 'GK', 'GK', 85),
    mkSlot('cb1', 'CB', 'CB', 85), mkSlot('cb2', 'CB', 'CB', 85),
    mkSlot('lb', 'LB', 'LB', 85), mkSlot('rb', 'RB', 'RB', 85),
    mkSlot('cm1', 'CM', 'CM', 85), mkSlot('cm2', 'CM', 'CM', 85), mkSlot('cm3', 'CM', 'CM', 85),
    mkSlot('lw', 'LW', 'LW', 85), mkSlot('rw', 'RW', 'RW', 85), mkSlot('st', 'ST', 'ST', 85),
  ]
  const outfieldIds = XI.filter((s) => s.position !== 'GK').map((s) => s.player!.id)

  it('attributes every one of your goals to an outfield starter', () => {
    for (let i = 0; i < 100; i++) {
      const r = runSimulation(XI)
      for (const m of r.matches) {
        expect(m.goals).toHaveLength(m.yourGoals)
        for (const g of m.goals) {
          expect(outfieldIds).toContain(g.scorerId)
          if (g.assistId !== null) expect(g.assistId).not.toBe(g.scorerId)
        }
      }
    }
  })

  it('playerStats totals reconcile with match goals and are sorted', () => {
    for (let i = 0; i < 100; i++) {
      const r = runSimulation(XI)
      expect(r.playerStats).toHaveLength(11)
      const totalGoals = r.playerStats.reduce((s, p) => s + p.goals, 0)
      const matchGoals = r.matches.reduce((s, m) => s + m.goals.length, 0)
      expect(totalGoals).toBe(matchGoals)
      const totalAssists = r.playerStats.reduce((s, p) => s + p.assists, 0)
      const matchAssists = r.matches.reduce(
        (s, m) => s + m.goals.filter((g) => g.assistId !== null).length,
        0,
      )
      expect(totalAssists).toBe(matchAssists)
      for (let k = 0; k < r.playerStats.length - 1; k++) {
        const a = r.playerStats[k], b = r.playerStats[k + 1]
        expect(b.goals - a.goals || b.assists - a.assists).toBeLessThanOrEqual(0)
      }
    }
  })
})
