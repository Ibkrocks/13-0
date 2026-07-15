# Phase 5: Results Experience — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the "results — coming soon" placeholder with a staged cinematic reveal (group results → real group table → knockout bracket → verdict splash) and a full summary screen (record, Golden Boot, XI recap with G/A, match list with scorers, Play Again), backed by an enriched simulation that plays the full group and attributes every goal.

**Architecture:** Simulation stays pure: a new `attribution.ts` module assigns scorers/assists, `simulation.ts` grows a full 4-team double round-robin with a real table and top-2 qualification, and `resultsUtils.ts` derives display structures (knockout ties, stage labels). The UI is one `ResultsScreen` orchestrating a step-indexed reveal state machine over small presentational components.

**Tech Stack:** Next.js 16 / React 19 / TypeScript / Zustand 5 / framer-motion / Tailwind 4 / Vitest.

**Spec:** `docs/superpowers/specs/2026-07-15-results-experience-design.md`

## Global Constraints

- Scorer weights by SLOT position group: ATT 12, MID 5, DEF 1, GK 0 (a GK never scores). Assist weights: MID 8, ATT 6, DEF 2, GK 0.5. Rating factor `(player.rating / 80) ** 2` multiplies both. Assist probability 0.7; assister ≠ scorer; opponent goals are never attributed.
- Group = you + 3 opponents, full double round-robin (12 matches). Standings tiebreak: points → goal difference → goals for → rating (all descending). Qualification = finish top 2; this REPLACES the old "<4 points" rule. Your table row is named `'Your XI'`.
- `is13and0` semantics unchanged (13 matches, all won in 90 minutes). `runSimulation(draftSlots)` signature unchanged.
- Golden "PERFECT SEASON · 13–0" treatment ONLY when `is13and0`; ordinary champions get a non-gold treatment.
- Any tap during the reveal skips to the final summary.
- Sharing, opponent scorers, and a full 16-team bracket are OUT of scope.
- Visual language: existing dark zinc palette + framer-motion; match surrounding code style. Win/loss accents: `text-emerald-400` / `text-rose-400`, draws zinc.
- Pure lib code (`src/lib/*`) must not import React or Zustand.

---

### Task 1: Goal attribution module

**Files:**
- Create: `src/lib/attribution.ts`
- Modify: `src/types/game.ts` (add `MatchGoal`, `GroupTableRow`, `PlayerSeasonStats` — do NOT touch `MatchResult`/`SimulationResult` yet; Task 2 does that)
- Test: `tests/attribution.test.ts`

**Interfaces:**
- Consumes: `DraftSlot`, `Player` from `@/types/game`; `POSITION_GROUPS` from `@/lib/positionUtils`.
- Produces: `attributeGoals(draftSlots: DraftSlot[], goalCount: number): MatchGoal[]` and the three new types. Task 2 calls `attributeGoals` once per simulated match of yours.

- [ ] **Step 1: Add types to `src/types/game.ts`**

Append after the Simulation types section:

```typescript
export type MatchGoal = {
  scorerId: string            // drafted player id
  assistId: string | null     // null = unassisted; never equals scorerId
}

export type GroupTableRow = {
  team: string          // display name; yours is 'Your XI'
  rating: number        // opponent rating; your team OVR for your row
  isYou: boolean
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  goalDifference: number
  points: number
}

export type PlayerSeasonStats = {
  playerId: string
  name: string
  goals: number
  assists: number
}
```

- [ ] **Step 2: Write the failing test `tests/attribution.test.ts`**

```ts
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
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run tests/attribution.test.ts`
Expected: FAIL — cannot resolve `@/lib/attribution`.

- [ ] **Step 4: Create `src/lib/attribution.ts`**

```ts
import type { DraftSlot, MatchGoal } from '@/types/game'
import { POSITION_GROUPS } from '@/lib/positionUtils'

type Group = 'GK' | 'DEF' | 'MID' | 'ATT'

// Scoring/assisting likelihood by the SLOT a player occupies.
const SCORER_BASE: Record<Group, number> = { GK: 0, DEF: 1, MID: 5, ATT: 12 }
const ASSIST_BASE: Record<Group, number> = { GK: 0.5, DEF: 2, MID: 8, ATT: 6 }
const ASSIST_PROBABILITY = 0.7

type Weighted = { id: string; weight: number }

function buildPool(draftSlots: DraftSlot[], base: Record<Group, number>): Weighted[] {
  return draftSlots
    .filter((s) => s.player !== null)
    .map((s) => ({
      id: s.player!.id,
      weight: base[POSITION_GROUPS[s.position]] * (s.player!.rating / 80) ** 2,
    }))
}

function weightedPick(pool: Weighted[]): string | null {
  const total = pool.reduce((sum, e) => sum + e.weight, 0)
  if (total <= 0) return null
  let r = Math.random() * total
  for (const e of pool) {
    r -= e.weight
    if (r <= 0) return e.id
  }
  return pool[pool.length - 1].id
}

/**
 * Assigns a scorer (and, ~70% of the time, an assister) to each of your goals
 * in one match. Opponent goals are never attributed.
 */
export function attributeGoals(draftSlots: DraftSlot[], goalCount: number): MatchGoal[] {
  const scorerPool = buildPool(draftSlots, SCORER_BASE)
  const goals: MatchGoal[] = []
  for (let i = 0; i < goalCount; i++) {
    const scorerId = weightedPick(scorerPool)
    if (!scorerId) break
    let assistId: string | null = null
    if (Math.random() < ASSIST_PROBABILITY) {
      const assistPool = buildPool(draftSlots, ASSIST_BASE).filter((e) => e.id !== scorerId)
      assistId = weightedPick(assistPool)
    }
    goals.push({ scorerId, assistId })
  }
  return goals
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/attribution.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 6: Run the whole suite, then commit**

Run: `npm test` — expected all pass (24 existing + 4 new).

```bash
git add src/lib/attribution.ts src/types/game.ts tests/attribution.test.ts
git commit -m "feat: goal and assist attribution module"
```

---

### Task 2: Full group simulation, table, and attribution wiring

**Files:**
- Modify: `src/lib/simulation.ts` (group section of `runSimulation`, plus `goals` on every pushed MatchResult, plus `playerStats`)
- Modify: `src/types/game.ts` (`MatchResult` gains `goals`; `SimulationResult` gains `groupTable` + `playerStats`)
- Test: `tests/simulation.test.ts` (extend)

**Interfaces:**
- Consumes: `attributeGoals(draftSlots, goalCount): MatchGoal[]` from `@/lib/attribution` (Task 1); `GroupTableRow`, `PlayerSeasonStats`, `MatchGoal` types (Task 1).
- Produces: `SimulationResult` now carries `groupTable: GroupTableRow[]` (4 sorted rows) and `playerStats: PlayerSeasonStats[]` (11 entries, sorted goals desc then assists desc); every `MatchResult` carries `goals: MatchGoal[]` with `goals.length === yourGoals`. Elimination from the group now means finishing 3rd/4th.

- [ ] **Step 1: Update types in `src/types/game.ts`**

In `MatchResult`, add after `opponentGoals`:

```typescript
  goals: MatchGoal[]          // your goals in order; length === yourGoals
```

In `SimulationResult`, add after `teamStrength`:

```typescript
  groupTable: GroupTableRow[]      // final 4-team standings, sorted
  playerStats: PlayerSeasonStats[] // per drafted player, goals desc then assists desc
```

(`npx tsc --noEmit` will fail until Step 4 — expected mid-task.)

- [ ] **Step 2: Write the failing tests — append to `tests/simulation.test.ts`**

Add `mkSlot` usage as-is (already defined in the file). Append these describes:

```ts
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
      for (let k = 0; k < r.playerStats.length - 1; k++) {
        const a = r.playerStats[k], b = r.playerStats[k + 1]
        expect(b.goals - a.goals || b.assists - a.assists).toBeLessThanOrEqual(0)
      }
    }
  })
})
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run tests/simulation.test.ts`
Expected: FAIL — `groupTable`/`playerStats`/`goals` do not exist (type + runtime).

- [ ] **Step 4: Rework `src/lib/simulation.ts`**

4a. Extend the imports:

```ts
import type {
  DraftSlot,
  ClubSeason,
  MatchResult,
  MatchStage,
  TeamStrength,
  SimulationResult,
  Player,
  GroupTableRow,
  PlayerSeasonStats,
} from '@/types/game'
import { POSITION_GROUPS } from '@/lib/positionUtils'
import { attributeGoals } from '@/lib/attribution'
import playersData from '../../data/players.json'
```

4b. Add below `simulatePenalties` (before `runSimulation`):

```ts
// ─── Group standings ─────────────────────────────────────────────────────────

/** Opponent-vs-opponent group match; home side gets +4 attack / +3 defense. */
function simulateOpponentMatch(home: Opponent, away: Opponent): { homeGoals: number; awayGoals: number } {
  const homeXG = xG(home.attack + 4, away.defense)
  const awayXG = xG(away.attack, home.defense + 3)
  return { homeGoals: poissonGoals(homeXG), awayGoals: poissonGoals(awayXG) }
}

type StandingAcc = {
  team: string
  rating: number
  isYou: boolean
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
}

function newAcc(team: string, rating: number, isYou: boolean): StandingAcc {
  return { team, rating, isYou, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0 }
}

function applyResult(a: StandingAcc, b: StandingAcc, aGoals: number, bGoals: number): void {
  a.goalsFor += aGoals
  a.goalsAgainst += bGoals
  b.goalsFor += bGoals
  b.goalsAgainst += aGoals
  if (aGoals > bGoals) { a.won++; b.lost++ }
  else if (aGoals < bGoals) { a.lost++; b.won++ }
  else { a.drawn++; b.drawn++ }
}

/** Points → goal difference → goals for → rating, all descending. */
function finalizeTable(accs: StandingAcc[]): GroupTableRow[] {
  const rows: GroupTableRow[] = accs.map((a) => ({
    team: a.team,
    rating: a.rating,
    isYou: a.isYou,
    played: a.won + a.drawn + a.lost,
    won: a.won,
    drawn: a.drawn,
    lost: a.lost,
    goalsFor: a.goalsFor,
    goalsAgainst: a.goalsAgainst,
    goalDifference: a.goalsFor - a.goalsAgainst,
    points: a.won * 3 + a.drawn,
  }))
  rows.sort(
    (x, y) =>
      y.points - x.points ||
      y.goalDifference - x.goalDifference ||
      y.goalsFor - x.goalsFor ||
      y.rating - x.rating,
  )
  return rows
}
```

4c. In `runSimulation`, REPLACE the group-stage section (from the `groupOpponents` loop through the `groupPoints < 4` check) with:

```ts
  const groupOpponents: Opponent[] = []
  for (let i = 0; i < 3; i++) {
    const opp = generateOpponent('group', usedOpponents)
    groupOpponents.push(opp)
    usedOpponents.push(opp.name)
  }

  const groupSchedule: { opp: Opponent; home: boolean; stage: MatchStage }[] = [
    { opp: groupOpponents[0], home: false, stage: 'group_1' },
    { opp: groupOpponents[1], home: true,  stage: 'group_2' },
    { opp: groupOpponents[2], home: false, stage: 'group_3' },
    { opp: groupOpponents[0], home: true,  stage: 'group_4' },
    { opp: groupOpponents[1], home: false, stage: 'group_5' },
    { opp: groupOpponents[2], home: true,  stage: 'group_6' },
  ]

  const myAcc = newAcc('Your XI', Math.round(strength.overall), true)
  const oppAccs = groupOpponents.map((o) => newAcc(o.name, o.rating, false))

  for (const { opp, home, stage } of groupSchedule) {
    const result = simulateMatch(strength, opp, home ? 1 : -1)
    applyResult(myAcc, oppAccs[groupOpponents.indexOf(opp)], result.myGoals, result.oppGoals)

    matches.push({
      stage,
      opponent: opp.name,
      opponentRating: opp.rating,
      yourGoals: result.myGoals,
      opponentGoals: result.oppGoals,
      goals: attributeGoals(draftSlots, result.myGoals),
      extraTime: false,
      penalties: false,
      penaltyWin: null,
      aggregateOut: false,
    })
  }

  // The other three teams play each other home and away (6 more matches)
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (i === j) continue
      const r = simulateOpponentMatch(groupOpponents[i], groupOpponents[j])
      applyResult(oppAccs[i], oppAccs[j], r.homeGoals, r.awayGoals)
    }
  }

  const groupTable = finalizeTable([myAcc, ...oppAccs])

  // Qualification: finish in the top 2 of the table
  if (groupTable.findIndex((row) => row.isYou) > 1) {
    eliminated = true
    exitStage = 'group_6'
  }
```

4d. In the knockout loop, add `goals` to both pushed MatchResults:
- leg 1 push: `goals: attributeGoals(draftSlots, l1.myGoals),` (after `opponentGoals`)
- leg 2 push: `goals: attributeGoals(draftSlots, l2.myGoals),`

In the final's push: `goals: attributeGoals(draftSlots, f.myGoals),`

4e. Before the `return`, build `playerStats`:

```ts
  // ── Per-player season stats ───────────────────────────────────────────────

  const statsById = new Map<string, PlayerSeasonStats>()
  for (const slot of draftSlots) {
    if (slot.player) {
      statsById.set(slot.player.id, {
        playerId: slot.player.id,
        name: slot.player.name,
        goals: 0,
        assists: 0,
      })
    }
  }
  for (const m of matches) {
    for (const g of m.goals) {
      const scorer = statsById.get(g.scorerId)
      if (scorer) scorer.goals++
      if (g.assistId) {
        const assister = statsById.get(g.assistId)
        if (assister) assister.assists++
      }
    }
  }
  const playerStats = [...statsById.values()].sort(
    (a, b) => b.goals - a.goals || b.assists - a.assists,
  )
```

4f. Add both fields to the returned object:

```ts
  return {
    teamStrength: strength,
    groupTable,
    playerStats,
    matches,
    ...
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx tsc --noEmit && npm test`
Expected: typecheck clean; all suites pass (the pre-existing `runSimulation` shape test must still pass — match-count and record invariants are unchanged by the top-2 rule).

- [ ] **Step 6: Commit**

```bash
git add src/lib/simulation.ts src/types/game.ts tests/simulation.test.ts
git commit -m "feat: full group round-robin with table, top-2 qualification, goal attribution"
```

---

### Task 3: Results display helpers (`resultsUtils`)

**Files:**
- Create: `src/lib/resultsUtils.ts`
- Test: `tests/resultsUtils.test.ts`

**Interfaces:**
- Consumes: `MatchResult`, `MatchStage` from `@/types/game`.
- Produces (used by Tasks 4–5):
  - `STAGE_LABELS: Record<MatchStage, string>`
  - `exitLabel(stage: MatchStage): string` — "at the Group Stage" / "in the Round of 16" / "in the Quarter-Finals" / "in the Semi-Finals" / "in the Final"
  - `type KnockoutRound = 'R16' | 'QF' | 'SF' | 'Final'`
  - `type KnockoutTie = { round: KnockoutRound; opponent: string; opponentRating: number; matches: MatchResult[]; aggMe: number; aggOpp: number; decidedBy: '90min' | 'aggregate' | 'pens'; won: boolean }`
  - `buildKnockoutTies(matches: MatchResult[]): KnockoutTie[]` — only rounds you actually played, in order.

- [ ] **Step 1: Write the failing test `tests/resultsUtils.test.ts`**

```ts
import { describe, it, expect } from 'vitest'
import { buildKnockoutTies, exitLabel, STAGE_LABELS } from '@/lib/resultsUtils'
import type { MatchResult, MatchStage } from '@/types/game'

function mkMatch(stage: MatchStage, yourGoals: number, opponentGoals: number, extra?: Partial<MatchResult>): MatchResult {
  return {
    stage, opponent: 'Test FC · 2010-11', opponentRating: 85,
    yourGoals, opponentGoals, goals: [],
    extraTime: false, penalties: false, penaltyWin: null, aggregateOut: false,
    ...extra,
  }
}

const groupMatches: MatchResult[] = (['group_1','group_2','group_3','group_4','group_5','group_6'] as MatchStage[])
  .map((s) => mkMatch(s, 2, 0))

describe('buildKnockoutTies', () => {
  it('returns [] for a group-stage exit', () => {
    expect(buildKnockoutTies(groupMatches)).toEqual([])
  })

  it('aggregates two-legged ties and flags aggregate wins', () => {
    const ties = buildKnockoutTies([
      ...groupMatches,
      mkMatch('r16_leg1', 1, 2),
      mkMatch('r16_leg2', 3, 0),
    ])
    expect(ties).toHaveLength(1)
    expect(ties[0]).toMatchObject({ round: 'R16', aggMe: 4, aggOpp: 2, decidedBy: 'aggregate', won: true })
    expect(ties[0].matches).toHaveLength(2)
  })

  it('flags penalty outcomes from the deciding leg', () => {
    const lost = buildKnockoutTies([
      ...groupMatches,
      mkMatch('qf_leg1', 1, 1),
      mkMatch('qf_leg2', 1, 1, { extraTime: true, penalties: true, penaltyWin: false }),
      // (buildKnockoutTies only sees stages that exist; feed QF without R16 to prove it filters by stage, not order)
    ])
    expect(lost).toHaveLength(1)
    expect(lost[0]).toMatchObject({ round: 'QF', decidedBy: 'pens', won: false })
  })

  it('treats the final as a one-match tie decided in 90 minutes', () => {
    const ties = buildKnockoutTies([mkMatch('final', 2, 1)])
    expect(ties).toHaveLength(1)
    expect(ties[0]).toMatchObject({ round: 'Final', aggMe: 2, aggOpp: 1, decidedBy: '90min', won: true })
  })
})

describe('labels', () => {
  it('exitLabel names every exit stage', () => {
    expect(exitLabel('group_6')).toBe('at the Group Stage')
    expect(exitLabel('r16_leg2')).toBe('in the Round of 16')
    expect(exitLabel('qf_leg2')).toBe('in the Quarter-Finals')
    expect(exitLabel('sf_leg2')).toBe('in the Semi-Finals')
    expect(exitLabel('final')).toBe('in the Final')
  })

  it('STAGE_LABELS covers matchdays and legs', () => {
    expect(STAGE_LABELS.group_3).toBe('Group · Matchday 3')
    expect(STAGE_LABELS.r16_leg1).toBe('Round of 16 · 1st Leg')
    expect(STAGE_LABELS.sf_leg2).toBe('Semi-Final · 2nd Leg')
    expect(STAGE_LABELS.final).toBe('Final')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/resultsUtils.test.ts`
Expected: FAIL — cannot resolve `@/lib/resultsUtils`.

- [ ] **Step 3: Create `src/lib/resultsUtils.ts`**

```ts
import type { MatchResult, MatchStage } from '@/types/game'

export const STAGE_LABELS: Record<MatchStage, string> = {
  group_1: 'Group · Matchday 1',
  group_2: 'Group · Matchday 2',
  group_3: 'Group · Matchday 3',
  group_4: 'Group · Matchday 4',
  group_5: 'Group · Matchday 5',
  group_6: 'Group · Matchday 6',
  r16_leg1: 'Round of 16 · 1st Leg',
  r16_leg2: 'Round of 16 · 2nd Leg',
  qf_leg1: 'Quarter-Final · 1st Leg',
  qf_leg2: 'Quarter-Final · 2nd Leg',
  sf_leg1: 'Semi-Final · 1st Leg',
  sf_leg2: 'Semi-Final · 2nd Leg',
  final: 'Final',
}

export function exitLabel(stage: MatchStage): string {
  if (stage.startsWith('group')) return 'at the Group Stage'
  if (stage.startsWith('r16')) return 'in the Round of 16'
  if (stage.startsWith('qf')) return 'in the Quarter-Finals'
  if (stage.startsWith('sf')) return 'in the Semi-Finals'
  return 'in the Final'
}

export type KnockoutRound = 'R16' | 'QF' | 'SF' | 'Final'

export type KnockoutTie = {
  round: KnockoutRound
  opponent: string
  opponentRating: number
  matches: MatchResult[]       // both legs, or the single final
  aggMe: number
  aggOpp: number
  decidedBy: '90min' | 'aggregate' | 'pens'
  won: boolean
}

const ROUNDS: { round: KnockoutRound; stages: MatchStage[] }[] = [
  { round: 'R16',   stages: ['r16_leg1', 'r16_leg2'] },
  { round: 'QF',    stages: ['qf_leg1', 'qf_leg2'] },
  { round: 'SF',    stages: ['sf_leg1', 'sf_leg2'] },
  { round: 'Final', stages: ['final'] },
]

/** Groups your knockout MatchResults into per-round ties, in playing order. */
export function buildKnockoutTies(matches: MatchResult[]): KnockoutTie[] {
  const ties: KnockoutTie[] = []
  for (const { round, stages } of ROUNDS) {
    const ms = matches.filter((m) => stages.includes(m.stage))
    if (ms.length === 0) continue
    const aggMe = ms.reduce((s, m) => s + m.yourGoals, 0)
    const aggOpp = ms.reduce((s, m) => s + m.opponentGoals, 0)
    const decider = ms[ms.length - 1]
    const decidedBy = decider.penalties ? 'pens' : round === 'Final' ? '90min' : 'aggregate'
    const won = decider.penalties ? decider.penaltyWin === true : aggMe > aggOpp
    ties.push({
      round,
      opponent: decider.opponent,
      opponentRating: decider.opponentRating,
      matches: ms,
      aggMe,
      aggOpp,
      decidedBy,
      won,
    })
  }
  return ties
}
```

- [ ] **Step 4: Run tests to verify they pass, then commit**

Run: `npx vitest run tests/resultsUtils.test.ts` → PASS (6 tests). Then `npm test` → all pass.

```bash
git add src/lib/resultsUtils.ts tests/resultsUtils.test.ts
git commit -m "feat: results display helpers - stage labels and knockout ties"
```

---

### Task 4: Presentational results components

**Files:**
- Create: `src/components/results/GroupTable.tsx`
- Create: `src/components/results/GoldenBoot.tsx`
- Create: `src/components/results/XIRecap.tsx`
- Create: `src/components/results/MatchList.tsx`
- Create: `src/components/results/KnockoutBracket.tsx`
- Create: `src/components/results/VerdictSplash.tsx`

No unit tests (no DOM test env in this project); gate is `npx tsc --noEmit`. Visual verification happens in Tasks 5–6.

**Interfaces:**
- Consumes: types from `@/types/game`; `STAGE_LABELS`, `exitLabel`, `KnockoutTie` from `@/lib/resultsUtils` (Task 3); `ratingColor` from `@/lib/positionUtils`.
- Produces the components with EXACTLY these props (Task 5 renders them):
  - `GroupTable { table: GroupTableRow[] }`
  - `GoldenBoot { stats: PlayerSeasonStats[] }`
  - `XIRecap { draftSlots: DraftSlot[]; formationName: string; stats: PlayerSeasonStats[] }`
  - `MatchList { matches: MatchResult[]; playerNames: Record<string, string> }`
  - `KnockoutBracket { ties: KnockoutTie[]; revealedCount: number }`
  - `VerdictSplash { result: SimulationResult; condensed?: boolean }`

- [ ] **Step 1: Create `GroupTable.tsx`**

```tsx
'use client'
import type { GroupTableRow } from '@/types/game'

export default function GroupTable({ table }: { table: GroupTableRow[] }) {
  return (
    <div className="w-full max-w-md rounded-xl border border-zinc-800 overflow-hidden">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-zinc-900/80 text-zinc-500">
            <th className="text-left px-3 py-2 font-medium">Team</th>
            {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((h) => (
              <th key={h} className="px-1.5 py-2 font-medium text-center">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.map((row, i) => (
            <tr
              key={row.team}
              className={`
                ${row.isYou ? 'bg-white/10 text-white font-semibold' : 'text-zinc-400'}
                ${i === 1 ? 'border-b border-dashed border-zinc-700' : ''}
              `}
            >
              <td className="px-3 py-2 text-left whitespace-nowrap">
                <span className="text-zinc-600 mr-2 font-mono">{i + 1}</span>
                {row.team}
              </td>
              <td className="px-1.5 py-2 text-center">{row.played}</td>
              <td className="px-1.5 py-2 text-center">{row.won}</td>
              <td className="px-1.5 py-2 text-center">{row.drawn}</td>
              <td className="px-1.5 py-2 text-center">{row.lost}</td>
              <td className="px-1.5 py-2 text-center">{row.goalsFor}</td>
              <td className="px-1.5 py-2 text-center">{row.goalsAgainst}</td>
              <td className="px-1.5 py-2 text-center">
                {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
              </td>
              <td className="px-1.5 py-2 text-center font-bold">{row.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[10px] text-zinc-600 px-3 py-1.5 bg-zinc-900/50">Top 2 advance to the knockouts</p>
    </div>
  )
}
```

- [ ] **Step 2: Create `GoldenBoot.tsx`**

```tsx
'use client'
import type { PlayerSeasonStats } from '@/types/game'

const RANK_COLORS = ['text-yellow-400', 'text-zinc-300', 'text-amber-600']

export default function GoldenBoot({ stats }: { stats: PlayerSeasonStats[] }) {
  const top = stats.filter((s) => s.goals > 0).slice(0, 3)
  if (top.length === 0) return null

  return (
    <div className="w-full max-w-md">
      <p className="text-zinc-600 text-xs uppercase tracking-widest mb-2">Golden Boot</p>
      <div className="rounded-xl border border-zinc-800 divide-y divide-zinc-800/60">
        {top.map((s, i) => (
          <div key={s.playerId} className="flex items-center gap-3 px-4 py-2.5">
            <span className={`font-mono font-bold text-sm w-4 ${RANK_COLORS[i]}`}>{i + 1}</span>
            <span className="text-white text-sm font-semibold flex-1 truncate">{s.name}</span>
            <span className="text-white text-sm font-bold">{s.goals} {s.goals === 1 ? 'goal' : 'goals'}</span>
            <span className="text-zinc-500 text-xs">{s.assists} ast</span>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create `XIRecap.tsx`**

```tsx
'use client'
import type { DraftSlot, PlayerSeasonStats } from '@/types/game'
import { ratingColor } from '@/lib/positionUtils'

type Props = {
  draftSlots: DraftSlot[]
  formationName: string
  stats: PlayerSeasonStats[]
}

export default function XIRecap({ draftSlots, formationName, stats }: Props) {
  const statsById = new Map(stats.map((s) => [s.playerId, s]))

  return (
    <div className="w-full max-w-md">
      <p className="text-zinc-600 text-xs uppercase tracking-widest mb-2">Your XI · {formationName}</p>
      <div className="rounded-xl border border-zinc-800 divide-y divide-zinc-800/60">
        {draftSlots.map((slot) => {
          if (!slot.player) return null
          const s = statsById.get(slot.player.id)
          return (
            <div key={slot.slotId} className="flex items-center gap-3 px-4 py-2">
              <span className="text-zinc-500 text-xs font-mono w-9">{slot.position}</span>
              <span className={`text-xs font-bold w-6 text-center ${ratingColor(slot.player.rating).split(' ')[0]}`}>
                {slot.player.rating}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-semibold truncate">{slot.player.name}</p>
                <p className="text-zinc-600 text-[10px] truncate">
                  {slot.clubSeason ? `${slot.clubSeason.club} · ${slot.clubSeason.season}` : ''}
                </p>
              </div>
              <span className="text-zinc-400 text-xs font-mono whitespace-nowrap">
                {s?.goals ?? 0}G · {s?.assists ?? 0}A
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create `MatchList.tsx`**

```tsx
'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { MatchResult } from '@/types/game'
import { STAGE_LABELS } from '@/lib/resultsUtils'

type Props = {
  matches: MatchResult[]
  playerNames: Record<string, string>
}

function resultAccent(m: MatchResult): string {
  if (m.yourGoals > m.opponentGoals) return 'text-emerald-400'
  if (m.yourGoals < m.opponentGoals) return 'text-rose-400'
  return 'text-zinc-400'
}

function markers(m: MatchResult): string[] {
  const out: string[] = []
  if (m.extraTime) out.push('AET')
  if (m.penalties) out.push(m.penaltyWin ? 'Won on pens' : 'Lost on pens')
  if (m.aggregateOut) out.push('Out on aggregate')
  return out
}

export default function MatchList({ matches, playerNames }: Props) {
  const [expanded, setExpanded] = useState<number | null>(null)

  return (
    <div className="w-full max-w-md">
      <p className="text-zinc-600 text-xs uppercase tracking-widest mb-2">All Matches</p>
      <div className="rounded-xl border border-zinc-800 divide-y divide-zinc-800/60">
        {matches.map((m, i) => (
          <div key={m.stage}>
            <button
              onClick={() => setExpanded(expanded === i ? null : i)}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/[0.03] cursor-pointer"
            >
              <div className="flex-1 min-w-0">
                <p className="text-zinc-500 text-[10px] uppercase tracking-wide">{STAGE_LABELS[m.stage]}</p>
                <p className="text-white text-sm font-semibold truncate">{m.opponent}</p>
                {markers(m).length > 0 && (
                  <p className="text-zinc-500 text-[10px]">{markers(m).join(' · ')}</p>
                )}
              </div>
              <span className={`font-mono font-bold text-base ${resultAccent(m)}`}>
                {m.yourGoals}–{m.opponentGoals}
              </span>
            </button>
            <AnimatePresence>
              {expanded === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-3 flex flex-col gap-1">
                    {m.goals.length === 0 ? (
                      <p className="text-zinc-600 text-xs">No goals scored</p>
                    ) : (
                      m.goals.map((g, gi) => (
                        <p key={gi} className="text-zinc-400 text-xs">
                          ⚽ {playerNames[g.scorerId] ?? 'Unknown'}
                          {g.assistId && (
                            <span className="text-zinc-600"> ({playerNames[g.assistId] ?? 'Unknown'})</span>
                          )}
                        </p>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Create `KnockoutBracket.tsx`**

```tsx
'use client'
import { motion } from 'framer-motion'
import type { KnockoutTie, KnockoutRound } from '@/lib/resultsUtils'

const ALL_ROUNDS: { round: KnockoutRound; label: string }[] = [
  { round: 'R16', label: 'Round of 16' },
  { round: 'QF', label: 'Quarter-Final' },
  { round: 'SF', label: 'Semi-Final' },
  { round: 'Final', label: 'Final' },
]

type Props = {
  ties: KnockoutTie[]
  revealedCount: number   // how many ties to show; pass ties.length in the summary
}

export default function KnockoutBracket({ ties, revealedCount }: Props) {
  return (
    <div className="w-full max-w-md flex flex-col gap-2">
      {ALL_ROUNDS.map(({ round, label }) => {
        const tieIndex = ties.findIndex((t) => t.round === round)
        const tie = tieIndex >= 0 && tieIndex < revealedCount ? ties[tieIndex] : null
        const neverReached = tieIndex === -1

        return (
          <div
            key={round}
            className={`rounded-xl border px-4 py-3 ${
              tie
                ? tie.won
                  ? 'border-emerald-500/30 bg-emerald-500/[0.04]'
                  : 'border-rose-500/30 bg-rose-500/[0.04]'
                : 'border-zinc-800/60'
            }`}
          >
            <p className="text-zinc-500 text-[10px] uppercase tracking-widest mb-1">{label}</p>
            {tie ? (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <div className="flex items-center justify-between">
                  <p className="text-white text-sm font-semibold truncate">{tie.opponent}</p>
                  <p className={`font-mono font-bold ${tie.won ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {tie.round === 'Final' ? `${tie.aggMe}–${tie.aggOpp}` : `agg ${tie.aggMe}–${tie.aggOpp}`}
                  </p>
                </div>
                <p className="text-zinc-500 text-xs mt-0.5">
                  {tie.round !== 'Final' &&
                    `Legs: ${tie.matches.map((m) => `${m.yourGoals}–${m.opponentGoals}`).join(', ')}`}
                  {tie.decidedBy === 'pens' && (tie.won ? ' · won on penalties' : ' · lost on penalties')}
                  {tie.matches.some((m) => m.extraTime) && ' · after extra time'}
                </p>
              </motion.div>
            ) : (
              <p className="text-zinc-700 text-sm">{neverReached ? '—' : '…'}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 6: Create `VerdictSplash.tsx`**

```tsx
'use client'
import { motion } from 'framer-motion'
import type { SimulationResult } from '@/types/game'
import { exitLabel } from '@/lib/resultsUtils'

type Props = {
  result: SimulationResult
  condensed?: boolean
}

export default function VerdictSplash({ result, condensed = false }: Props) {
  const { is13and0, outcome, exitStage } = result

  let kicker: string
  let headline: string
  let accent: string
  let glow = ''

  if (is13and0) {
    kicker = 'PERFECT SEASON'
    headline = '13–0'
    accent = 'text-yellow-400'
    glow = 'drop-shadow-[0_0_30px_rgba(250,204,21,0.45)]'
  } else if (outcome === 'champion') {
    kicker = 'CHAMPIONS OF EUROPE'
    headline = '🏆'
    accent = 'text-white'
    glow = 'drop-shadow-[0_0_24px_rgba(255,255,255,0.35)]'
  } else {
    kicker = 'KNOCKED OUT'
    headline = exitLabel(exitStage ?? 'group_6')
    accent = 'text-zinc-300'
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: condensed ? 1 : 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="flex flex-col items-center gap-1 text-center"
    >
      <p className={`uppercase tracking-[0.3em] font-semibold ${condensed ? 'text-xs' : 'text-sm'} ${is13and0 ? 'text-yellow-500/80' : 'text-zinc-500'}`}>
        {kicker}
      </p>
      <p className={`font-black tracking-tight ${accent} ${glow} ${condensed ? 'text-4xl' : 'text-7xl'}`}>
        {headline}
      </p>
      {is13and0 && !condensed && (
        <p className="text-zinc-400 text-sm mt-2">Thirteen games. Thirteen wins. Immortal.</p>
      )}
    </motion.div>
  )
}
```

- [ ] **Step 7: Typecheck, then commit**

Run: `npx tsc --noEmit` → clean (components are unreferenced but must compile).

```bash
git add src/components/results
git commit -m "feat: results presentational components"
```

---

### Task 5: ResultsScreen reveal state machine + wiring

**Files:**
- Create: `src/components/results/ResultsScreen.tsx`
- Modify: `src/app/page.tsx` (render ResultsScreen for `phase === 'results'`)
- Modify: `src/components/simulate/SimulateScreen.tsx` (remove the `console.log('Simulation Result:', result)` line — results are visible now)

**Interfaces:**
- Consumes: everything from Tasks 3–4 with the exact prop shapes listed in Task 4; store fields `simulationResult`, `draftSlots`, `selectedFormation`, `resetGame`.
- Produces: the complete results experience.

- [ ] **Step 1: Create `ResultsScreen.tsx`**

```tsx
'use client'
import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'
import { buildKnockoutTies, STAGE_LABELS } from '@/lib/resultsUtils'
import type { MatchResult } from '@/types/game'
import GroupTable from './GroupTable'
import KnockoutBracket from './KnockoutBracket'
import VerdictSplash from './VerdictSplash'
import GoldenBoot from './GoldenBoot'
import XIRecap from './XIRecap'
import MatchList from './MatchList'

type RevealStep =
  | { kind: 'group'; index: number }
  | { kind: 'table' }
  | { kind: 'through' }
  | { kind: 'tie'; index: number }
  | { kind: 'verdict' }
  | { kind: 'summary' }

const STEP_DURATIONS: Record<RevealStep['kind'], number> = {
  group: 650,
  table: 2200,
  through: 1400,
  tie: 1700,
  verdict: 2400,
  summary: 0,
}

export default function ResultsScreen() {
  const { simulationResult, draftSlots, selectedFormation, resetGame } = useGameStore()

  const ties = useMemo(
    () => (simulationResult ? buildKnockoutTies(simulationResult.matches) : []),
    [simulationResult],
  )

  const steps = useMemo<RevealStep[]>(() => {
    if (!simulationResult) return [{ kind: 'summary' }]
    const s: RevealStep[] = []
    for (let i = 0; i < 6; i++) s.push({ kind: 'group', index: i })
    s.push({ kind: 'table' })
    if (simulationResult.outcome !== 'group_exit') {
      s.push({ kind: 'through' })
      for (let i = 0; i < ties.length; i++) s.push({ kind: 'tie', index: i })
    }
    s.push({ kind: 'verdict' })
    s.push({ kind: 'summary' })
    return s
  }, [simulationResult, ties])

  const [stepIdx, setStepIdx] = useState(0)
  const step = steps[stepIdx]

  useEffect(() => {
    if (step.kind === 'summary') return
    const t = setTimeout(
      () => setStepIdx((i) => Math.min(i + 1, steps.length - 1)),
      STEP_DURATIONS[step.kind],
    )
    return () => clearTimeout(t)
  }, [stepIdx, step.kind, steps.length])

  // Guard: landing here without a result (e.g. hot reload) restarts the game
  useEffect(() => {
    if (!simulationResult) resetGame()
  }, [simulationResult, resetGame])
  if (!simulationResult) return null

  const groupMatches = simulationResult.matches.filter((m) => m.stage.startsWith('group'))
  const playerNames = Object.fromEntries(simulationResult.playerStats.map((s) => [s.playerId, s.name]))
  const skip = () => setStepIdx(steps.length - 1)

  const revealedGroupRows =
    step.kind === 'group' ? step.index + 1 : 6

  return (
    <div
      className="min-h-screen bg-zinc-950 flex flex-col items-center px-4 py-8 gap-6"
      onClick={step.kind === 'summary' ? undefined : skip}
    >
      {step.kind !== 'summary' && (
        <>
          {/* Header during reveal */}
          <div className="flex items-center justify-between w-full max-w-md">
            <h1 className="text-white font-bold text-2xl tracking-tight">13–0</h1>
            <p className="text-zinc-600 text-xs">tap to skip</p>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center w-full gap-4">
            <AnimatePresence mode="wait">
              {step.kind === 'group' && (
                <motion.div
                  key="group-reveal"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full max-w-md flex flex-col gap-2"
                >
                  <p className="text-zinc-500 text-xs uppercase tracking-widest text-center mb-2">Group Stage</p>
                  {groupMatches.slice(0, revealedGroupRows).map((m: MatchResult) => (
                    <motion.div
                      key={m.stage}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between rounded-lg border border-zinc-800 px-4 py-2"
                    >
                      <div>
                        <p className="text-zinc-600 text-[10px] uppercase">{STAGE_LABELS[m.stage]}</p>
                        <p className="text-white text-sm font-semibold">{m.opponent}</p>
                      </div>
                      <span
                        className={`font-mono font-bold ${
                          m.yourGoals > m.opponentGoals
                            ? 'text-emerald-400'
                            : m.yourGoals < m.opponentGoals
                              ? 'text-rose-400'
                              : 'text-zinc-400'
                        }`}
                      >
                        {m.yourGoals}–{m.opponentGoals}
                      </span>
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {(step.kind === 'table' || step.kind === 'through') && (
                <motion.div
                  key="table-reveal"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="w-full flex flex-col items-center gap-4"
                >
                  <p className="text-zinc-500 text-xs uppercase tracking-widest">Final Standings</p>
                  <GroupTable table={simulationResult.groupTable} />
                  {step.kind === 'through' && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-emerald-400 text-sm font-semibold tracking-wide"
                    >
                      Through to the knockouts →
                    </motion.p>
                  )}
                </motion.div>
              )}

              {step.kind === 'tie' && (
                <motion.div
                  key="bracket-reveal"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="w-full flex flex-col items-center gap-4"
                >
                  <p className="text-zinc-500 text-xs uppercase tracking-widest">The Knockouts</p>
                  <KnockoutBracket ties={ties} revealedCount={step.index + 1} />
                </motion.div>
              )}

              {step.kind === 'verdict' && (
                <motion.div key="verdict-reveal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <VerdictSplash result={simulationResult} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      )}

      {step.kind === 'summary' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="w-full flex flex-col items-center gap-6"
        >
          <VerdictSplash result={simulationResult} condensed />

          {/* Record strip */}
          <div className="flex items-center gap-5 text-sm">
            <span className="text-white font-bold">
              {simulationResult.finalRecord.wins}W-{simulationResult.finalRecord.draws}D-{simulationResult.finalRecord.losses}L
            </span>
            <span className="text-zinc-500">
              GF {simulationResult.finalRecord.goalsFor} · GA {simulationResult.finalRecord.goalsAgainst}
            </span>
            <span className="text-zinc-500">OVR {simulationResult.teamStrength.overall}</span>
          </div>

          <GoldenBoot stats={simulationResult.playerStats} />
          <XIRecap
            draftSlots={draftSlots}
            formationName={selectedFormation?.name ?? ''}
            stats={simulationResult.playerStats}
          />
          <div className="w-full max-w-md flex flex-col gap-2">
            <p className="text-zinc-600 text-xs uppercase tracking-widest">Group Stage</p>
            <GroupTable table={simulationResult.groupTable} />
          </div>
          {ties.length > 0 && (
            <div className="w-full max-w-md flex flex-col gap-2">
              <p className="text-zinc-600 text-xs uppercase tracking-widest">Knockout Run</p>
              <KnockoutBracket ties={ties} revealedCount={ties.length} />
            </div>
          )}
          <MatchList matches={simulationResult.matches} playerNames={playerNames} />

          <button
            onClick={resetGame}
            className="w-full max-w-md py-4 rounded-2xl bg-white text-zinc-950 font-bold text-lg tracking-wide hover:bg-zinc-100 active:scale-95 transition-all cursor-pointer"
          >
            Play Again
          </button>
        </motion.div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Wire `src/app/page.tsx`**

Add the import and branch (replacing the placeholder fallback for results):

```tsx
import ResultsScreen from '@/components/results/ResultsScreen'
// inside Home():
if (phase === 'results') return <ResultsScreen />
```

Keep the existing "coming soon" fallback div as the unreachable default.

- [ ] **Step 3: Remove the debug log from `SimulateScreen.tsx`**

Delete the line `console.log('Simulation Result:', result)` in the timeout callback.

- [ ] **Step 4: Gates**

Run: `npx tsc --noEmit && npm test && npm run build`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/results/ResultsScreen.tsx src/app/page.tsx src/components/simulate/SimulateScreen.tsx
git commit -m "feat: staged results reveal with summary screen"
```

---

### Task 6: End-to-end verification

**Files:** none committed (a temporary local edit is made and reverted)

- [ ] **Step 1: Full gate**

Run: `npx tsc --noEmit && npm test && npm run build` → all pass.

- [ ] **Step 2: Natural play-through**

Dev server (`.claude/launch.json` name `dev`) → play a full game (Easy difficulty for speed) → Simulate. Verify:
1. Loading screen still cycles, then the reveal starts: 6 group rows tick in one by one.
2. Group table appears, your row highlighted, standings arithmetic sane (P=6 for all, top-2 note shown).
3. If through: bracket reveals round by round with leg scores + aggregate; run stops at the exit round (rose accent) or continues to the final.
4. Verdict splash matches the outcome; then the summary renders: record strip, Golden Boot (top 3 with goals), XI recap with per-player G/A, group table, bracket, match list.
5. Expanding a match shows scorers with assists in parentheses; totals eyeball-match the Golden Boot.
6. Tapping during the reveal skips straight to the summary.
7. Play Again returns to the formation screen with a clean state.

- [ ] **Step 3: Forced-verdict visual checks (temporary edit, then revert)**

The 13-0 and champion splashes are too rare to hit naturally. In `SimulateScreen.tsx`, temporarily force the result before `setSimulationResult(result)`:

```ts
// TEMP: force a perfect season for splash verification — DO NOT COMMIT
result.matches = result.matches.map((m) => ({
  ...m, yourGoals: Math.max(m.yourGoals, m.opponentGoals + 1),
  extraTime: false, penalties: false, penaltyWin: null, aggregateOut: false,
}))
result.outcome = 'champion'
result.exitStage = undefined
result.is13and0 = true
```

(This produces inconsistent match counts if the run ended early — fine for a visual check of the splash only; note the caveat in your report if the run wasn't a natural 13-match run.) Verify the golden PERFECT SEASON · 13–0 splash + condensed golden summary header. Then set only `result.is13and0 = false` (keep the rest) and verify the non-gold CHAMPIONS treatment. **Revert the temporary edit completely** (`git checkout -- src/components/simulate/SimulateScreen.tsx` or undo by hand) and confirm `git status` is clean.

- [ ] **Step 4: Group-exit path**

Play again with a deliberately weak XI (draft low-rated eligible players) on any difficulty; if the run exits at the group stage, verify: reveal jumps from table straight to the "KNOCKED OUT / at the Group Stage" verdict, no bracket section in the summary, match list shows exactly 6 matches. (If the weak team still qualifies, repeat once; note the observed path in the report either way.)

- [ ] **Step 5: Report**

No commit unless fixes were needed (commit any fix separately with a clear message).
