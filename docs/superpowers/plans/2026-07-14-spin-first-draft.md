# Spin-First Draft with Career-Based Position Eligibility — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Invert the draft flow (spin the club first, then place an eligible player into any empty slot) with per-player career-based position eligibility and an Easy/Normal/Hard re-spin difficulty system.

**Architecture:** Eligibility is a pure data overlay: `data/altPositions.json` maps player id → additional career positions; `src/lib/eligibility.ts` resolves a player's full eligible-position list. The Zustand store gains `difficulty`/`respinsLeft` and replaces the index-driven `draftPlayer` with `draftPlayerToSlot(playerId, slotId)`. Draft UI reworks around: spin → squad list (ineligible greyed) → slot chooser → lock in. Team strength and reorder swaps respect slot positions and eligibility.

**Tech Stack:** Next.js 16 / React 19 / TypeScript / Zustand 5 / framer-motion / Tailwind 4. Tests: Vitest (added in Task 1).

**Spec:** `docs/superpowers/specs/2026-07-14-spin-first-draft-design.md`

## Global Constraints

- Eligibility comes ONLY from `data/altPositions.json` + the player's natural `position`. No generic adjacency rules.
- Curation guideline: a player's top 2–3 career positions by real appearance volume (~50+ apps as a guideline, curator discretion). Mapping: SS→CAM, CF→ST, DM→CDM, AM→CAM, LWB→LB, RWB→RB.
- GK never crosses to outfield or vice versa.
- Difficulty re-spin budgets: easy=Infinity, normal=3, hard=0. Dead spins are always free.
- The user always chooses the slot explicitly, even when only one is eligible.
- Existing visual style: dark zinc palette, framer-motion micro-animations — match surrounding code.
- The data pipeline in `scripts/` (merge.ts, validate.ts) must not be modified.

---

### Task 1: Tooling — git repo + Vitest

**Files:**
- Create: `vitest.config.ts`
- Modify: `package.json` (add `test` script, add vitest devDependency)

**Interfaces:**
- Produces: `npm test` runs vitest; git repo exists for all later commit steps.

- [ ] **Step 1: Initialize git repo (skip if `.git` exists in project root)**

```bash
cd C:/Users/ibuku/Desktop/13-0
git init -b main
git add -A
git commit -m "chore: baseline before spin-first draft redesign"
```

Note: `.gitignore` already exists at project root (covers `node_modules`, `.next`). The parent directory `C:\Users\ibuku` contains a stray commit-less repo — `git init` here shadows it correctly.

- [ ] **Step 2: Install vitest**

Run: `npm install -D vitest`

- [ ] **Step 3: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
})
```

- [ ] **Step 4: Add test script to `package.json`**

In `"scripts"`, add: `"test": "vitest run"`

- [ ] **Step 5: Verify vitest runs (no tests yet — expect "No test files found" exit)**

Run: `npm test`
Expected: vitest starts, reports no test files matching `tests/**/*.test.ts`. That's fine.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json vitest.config.ts
git commit -m "chore: add vitest"
```

---

### Task 2: Eligibility module

**Files:**
- Create: `data/altPositions.json` (starter — full curation is Task 3)
- Create: `src/lib/eligibility.ts`
- Modify: `src/types/game.ts` (add `Difficulty` type — used by Tasks 4–6)
- Test: `tests/eligibility.test.ts`

**Interfaces:**
- Consumes: `Player`, `Position` from `@/types/game`; `data/altPositions.json`.
- Produces:
  - `getEligiblePositions(player: Player): Position[]` — natural position first, then alts.
  - `isEligibleFor(player: Player, slotPosition: Position): boolean`
  - `type Difficulty = 'easy' | 'normal' | 'hard'` in `@/types/game`.

- [ ] **Step 1: Create starter `data/altPositions.json`**

Verify real ids first: `node -e "const d=require('./data/players.json'); for (const cs of d) for (const p of cs.players) if (/ronaldo|lahm|schweinsteiger|iniesta/i.test(p.id)) console.log(p.id, p.position)"`

Use the actual ids printed (the ids below are the expected pattern `<club>-<season>-<name>`; correct them to what the command prints):

```json
{
  "real-madrid-2013-14-cristiano-ronaldo": ["RW", "ST"],
  "bayern-munich-2012-13-philipp-lahm": ["LB", "CDM"],
  "bayern-munich-2012-13-bastian-schweinsteiger": ["CDM", "RM"],
  "barcelona-2010-11-andres-iniesta": ["CAM", "LW"]
}
```

(Every player in the dataset gets reviewed in Task 3; this file just makes the module testable now.)

- [ ] **Step 2: Add `Difficulty` to `src/types/game.ts`**

Append under the Game state types section:

```typescript
export type Difficulty = 'easy' | 'normal' | 'hard'
```

- [ ] **Step 3: Write the failing test `tests/eligibility.test.ts`**

```ts
import { describe, it, expect } from 'vitest'
import { getEligiblePositions, isEligibleFor } from '@/lib/eligibility'
import type { Player } from '@/types/game'

function mkPlayer(id: string, position: Player['position']): Player {
  return {
    id,
    name: 'Test',
    nationality: 'XX',
    position,
    rating: 80,
    cl_appearances: 5,
    rating_source: 'estimated',
  }
}

describe('getEligiblePositions', () => {
  it('returns only the natural position for an uncurated player', () => {
    const p = mkPlayer('nobody-not-in-file', 'CB')
    expect(getEligiblePositions(p)).toEqual(['CB'])
  })

  it('returns natural position first plus curated alts', () => {
    // Use a real curated id from data/altPositions.json
    const p = mkPlayer('real-madrid-2013-14-cristiano-ronaldo', 'LW')
    const elig = getEligiblePositions(p)
    expect(elig[0]).toBe('LW')
    expect(elig).toContain('RW')
    expect(elig).toContain('ST')
  })

  it('never duplicates the natural position', () => {
    const p = mkPlayer('real-madrid-2013-14-cristiano-ronaldo', 'RW')
    const elig = getEligiblePositions(p)
    expect(elig.filter((x) => x === 'RW')).toHaveLength(1)
  })
})

describe('isEligibleFor', () => {
  it('rejects positions the player never played', () => {
    const p = mkPlayer('real-madrid-2013-14-cristiano-ronaldo', 'LW')
    expect(isEligibleFor(p, 'CB')).toBe(false)
    expect(isEligibleFor(p, 'GK')).toBe(false)
  })

  it('accepts natural and curated positions', () => {
    const p = mkPlayer('real-madrid-2013-14-cristiano-ronaldo', 'LW')
    expect(isEligibleFor(p, 'LW')).toBe(true)
    expect(isEligibleFor(p, 'ST')).toBe(true)
  })
})
```

(If Step 1 revealed different real ids, use those ids here — the test must reference entries that exist in the JSON.)

- [ ] **Step 4: Run test to verify it fails**

Run: `npx vitest run tests/eligibility.test.ts`
Expected: FAIL — cannot resolve `@/lib/eligibility`.

- [ ] **Step 5: Create `src/lib/eligibility.ts`**

```ts
import type { Player, Position } from '@/types/game'
import altPositionsData from '../../data/altPositions.json'

const ALT_POSITIONS = altPositionsData as Record<string, Position[]>

/**
 * A player's eligible positions = his natural position + curated career
 * alternates from data/altPositions.json. Natural position always first.
 */
export function getEligiblePositions(player: Player): Position[] {
  const alts = ALT_POSITIONS[player.id] ?? []
  return [player.position, ...alts.filter((p) => p !== player.position)]
}

export function isEligibleFor(player: Player, slotPosition: Position): boolean {
  return getEligiblePositions(player).includes(slotPosition)
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run tests/eligibility.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 7: Commit**

```bash
git add data/altPositions.json src/lib/eligibility.ts src/types/game.ts tests/eligibility.test.ts
git commit -m "feat: career-based position eligibility module"
```

---

### Task 3: Curate altPositions.json for the full dataset

**Files:**
- Modify: `data/altPositions.json` (full curation)
- Test: `tests/altPositionsData.test.ts`

**Interfaces:**
- Consumes: `data/players.json` (762 players, 45 club-seasons).
- Produces: complete curated overlay used by `getEligiblePositions`.

This is a content-authoring task. The curator (the executing agent) works from career knowledge in the spirit of Transfermarkt data: a player gets an alternate position only if he played it in **real volume** across his career (~50+ appearances guideline, discretion allowed). One-off cameos do not count. Career-wide window, not just the dataset's 5 seasons. Position mapping: SS→CAM, CF→ST, DM→CDM, AM→CAM, LWB→LB, RWB→RB. When unsure, leave the player out — natural position only is the safe default.

Reference examples from the user: C. Ronaldo LW/RW/ST; Lahm RB/LB (plus his Guardiola-era CDM spell); Schweinsteiger CM/CDM/RM/LM; Müller CAM/RW (SS mapped to CAM); Iniesta CM/LW/CAM.

- [ ] **Step 1: Write the failing data-validation test `tests/altPositionsData.test.ts`**

```ts
import { describe, it, expect } from 'vitest'
import altPositions from '../data/altPositions.json'
import playersData from '../data/players.json'
import type { ClubSeason, Position } from '@/types/game'

const VALID_POSITIONS: Position[] = [
  'GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST',
]
const OUTFIELD = VALID_POSITIONS.filter((p) => p !== 'GK')

const clubs = playersData as ClubSeason[]
const playerById = new Map(clubs.flatMap((cs) => cs.players.map((p) => [p.id, p])))
const entries = Object.entries(altPositions as Record<string, string[]>)

describe('altPositions.json data quality', () => {
  it('every key is a real player id', () => {
    const unknown = entries.filter(([id]) => !playerById.has(id)).map(([id]) => id)
    expect(unknown).toEqual([])
  })

  it('every value is a non-empty list of 1-3 valid positions', () => {
    for (const [id, alts] of entries) {
      expect(alts.length, id).toBeGreaterThanOrEqual(1)
      expect(alts.length, id).toBeLessThanOrEqual(3)
      for (const pos of alts) expect(VALID_POSITIONS, `${id}: ${pos}`).toContain(pos)
    }
  })

  it('no alt duplicates the natural position and no duplicate alts', () => {
    for (const [id, alts] of entries) {
      const natural = playerById.get(id)!.position
      expect(alts, id).not.toContain(natural)
      expect(new Set(alts).size, id).toBe(alts.length)
    }
  })

  it('GK never crosses to outfield and vice versa', () => {
    for (const [id, alts] of entries) {
      const natural = playerById.get(id)!.position
      if (natural === 'GK') expect(alts, id).toEqual([])
      else for (const pos of alts) expect(OUTFIELD, id).toContain(pos)
    }
  })

  it('has meaningful coverage (at least 80 curated players)', () => {
    expect(entries.length).toBeGreaterThanOrEqual(80)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/altPositionsData.test.ts`
Expected: FAIL on the coverage assertion (starter file has ~4 entries).

- [ ] **Step 3: Print the full worklist**

Run:
```bash
node -e "const d=require('./data/players.json'); for (const cs of d) { console.log('== ' + cs.club + ' ' + cs.season); for (const p of cs.players) console.log('  ' + p.id + ' | ' + p.position + ' | ' + p.name) }" > /tmp/worklist.txt
```
Review every club-season block in the worklist.

- [ ] **Step 4: Author the curated overlay**

Rewrite `data/altPositions.json` with an entry for **every player you can confidently attribute 2-3 career positions to** (expect roughly 100–250 of the 762 — most squad players genuinely play one position). Work club-by-club through the worklist. Keys are exact player ids from the worklist; values are arrays of additional positions (natural position excluded).

- [ ] **Step 5: Run the validation test until it passes**

Run: `npx vitest run tests/altPositionsData.test.ts`
Expected: PASS (5 tests). Fix any flagged ids/positions and re-run.

- [ ] **Step 6: Run the whole suite**

Run: `npm test`
Expected: PASS (eligibility + data tests).

- [ ] **Step 7: Commit**

```bash
git add data/altPositions.json tests/altPositionsData.test.ts
git commit -m "data: curate career alt positions for dataset players"
```

---

### Task 4: Store rework — difficulty, re-spins, draftPlayerToSlot

**Files:**
- Modify: `src/store/gameStore.ts`
- Test: `tests/gameStore.test.ts`

**Interfaces:**
- Consumes: `isEligibleFor` from `@/lib/eligibility`; `Difficulty` from `@/types/game`.
- Produces (relied on by Tasks 5–8):
  - `difficulty: Difficulty`, `setDifficulty(d: Difficulty): void`
  - `respinsLeft: number` (Infinity on easy; set when formation locks in)
  - `spendRespin(): void` — decrements finite budget, clears `currentSpin`
  - `clearSpin(): void` — clears `currentSpin` without touching the budget (dead spins)
  - `draftPlayerToSlot(playerId: string, slotId: string): void`
  - REMOVED: `currentSlotIndex`, `draftPlayer` — later tasks must not reference them.

- [ ] **Step 1: Write the failing test `tests/gameStore.test.ts`**

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { useGameStore } from '@/store/gameStore'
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
    useGameStore.getState().selectFormation('4-3-3')
    expect(useGameStore.getState().respinsLeft).toBe(0)

    useGameStore.getState().resetGame()
    useGameStore.getState().setDifficulty('easy')
    useGameStore.getState().selectFormation('4-3-3')
    expect(useGameStore.getState().respinsLeft).toBe(Infinity)
  })

  it('spendRespin decrements a finite budget and clears the spin', () => {
    useGameStore.getState().setDifficulty('normal')
    useGameStore.getState().selectFormation('4-3-3')
    useGameStore.getState().setCurrentSpin(testClub)
    useGameStore.getState().spendRespin()
    expect(useGameStore.getState().respinsLeft).toBe(2)
    expect(useGameStore.getState().currentSpin).toBeNull()
  })

  it('spendRespin does nothing when the budget is 0', () => {
    useGameStore.getState().setDifficulty('hard')
    useGameStore.getState().selectFormation('4-3-3')
    useGameStore.getState().setCurrentSpin(testClub)
    useGameStore.getState().spendRespin()
    expect(useGameStore.getState().respinsLeft).toBe(0)
    expect(useGameStore.getState().currentSpin).not.toBeNull()
  })

  it('clearSpin clears without touching the budget', () => {
    useGameStore.getState().selectFormation('4-3-3')
    useGameStore.getState().setCurrentSpin(testClub)
    useGameStore.getState().clearSpin()
    expect(useGameStore.getState().respinsLeft).toBe(3)
    expect(useGameStore.getState().currentSpin).toBeNull()
  })
})

describe('draftPlayerToSlot', () => {
  it('places an eligible player into the chosen empty slot', () => {
    useGameStore.getState().selectFormation('4-3-3')
    useGameStore.getState().setCurrentSpin(testClub)
    const gkSlot = useGameStore.getState().draftSlots.find((s) => s.position === 'GK')!
    useGameStore.getState().draftPlayerToSlot('t-gk', gkSlot.slotId)

    const slot = useGameStore.getState().draftSlots.find((s) => s.slotId === gkSlot.slotId)!
    expect(slot.player?.id).toBe('t-gk')
    expect(useGameStore.getState().currentSpin).toBeNull()
  })

  it('rejects an ineligible placement (ST into CB slot)', () => {
    useGameStore.getState().selectFormation('4-3-3')
    useGameStore.getState().setCurrentSpin(testClub)
    const cbSlot = useGameStore.getState().draftSlots.find((s) => s.position === 'CB')!
    useGameStore.getState().draftPlayerToSlot('t-st', cbSlot.slotId)

    const slot = useGameStore.getState().draftSlots.find((s) => s.slotId === cbSlot.slotId)!
    expect(slot.player).toBeNull()
    // spin is NOT consumed by a rejected placement
    expect(useGameStore.getState().currentSpin).not.toBeNull()
  })

  it('rejects placement into an occupied slot', () => {
    useGameStore.getState().selectFormation('4-3-3')
    useGameStore.getState().setCurrentSpin(testClub)
    const gkSlot = useGameStore.getState().draftSlots.find((s) => s.position === 'GK')!
    useGameStore.getState().draftPlayerToSlot('t-gk', gkSlot.slotId)

    useGameStore.getState().setCurrentSpin(testClub)
    useGameStore.getState().draftPlayerToSlot('t-gk', gkSlot.slotId)
    // still the first placement, second was a no-op (also a duplicate player)
    const filled = useGameStore.getState().draftSlots.filter((s) => s.player !== null)
    expect(filled).toHaveLength(1)
  })

  it('advances to reordering when the 11th slot fills', () => {
    useGameStore.getState().selectFormation('4-3-3')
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
    useGameStore.getState().selectFormation('4-3-3')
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/gameStore.test.ts`
Expected: FAIL — `setDifficulty` / `spendRespin` / `draftPlayerToSlot` do not exist.

- [ ] **Step 3: Rewrite `src/store/gameStore.ts`**

Full new content:

```ts
import { create } from 'zustand'
import type {
  GamePhase,
  Difficulty,
  FormationName,
  FormationDefinition,
  DraftSlot,
  ClubSeason,
  SimulationResult,
} from '@/types/game'
import { getFormation } from '@/data/formations'
import { isEligibleFor } from '@/lib/eligibility'

const RESPIN_BUDGET: Record<Difficulty, number> = {
  easy: Infinity,
  normal: 3,
  hard: 0,
}

type GameStore = {
  // ── Phase ──────────────────────────────────────────────────────────────────
  phase: GamePhase
  setPhase: (phase: GamePhase) => void

  // ── Difficulty ─────────────────────────────────────────────────────────────
  difficulty: Difficulty
  setDifficulty: (d: Difficulty) => void
  respinsLeft: number
  spendRespin: () => void
  clearSpin: () => void

  // ── Formation ──────────────────────────────────────────────────────────────
  selectedFormation: FormationDefinition | null
  selectFormation: (name: FormationName) => void

  // ── Draft ──────────────────────────────────────────────────────────────────
  draftSlots: DraftSlot[]
  currentSpin: ClubSeason | null
  setCurrentSpin: (cs: ClubSeason) => void
  draftPlayerToSlot: (playerId: string, slotId: string) => void
  isDraftComplete: () => boolean

  // ── Position swap (reordering phase) ──────────────────────────────────────
  swapPositions: (slotIdA: string, slotIdB: string) => void

  // ── Simulation ─────────────────────────────────────────────────────────────
  simulationResult: SimulationResult | null
  setSimulationResult: (result: SimulationResult) => void

  // ── Reset ──────────────────────────────────────────────────────────────────
  resetGame: () => void
}

export const useGameStore = create<GameStore>((set, get) => ({
  // ── Phase ──────────────────────────────────────────────────────────────────
  phase: 'formation',
  setPhase: (phase) => set({ phase }),

  // ── Difficulty ─────────────────────────────────────────────────────────────
  difficulty: 'normal',
  setDifficulty: (d) => set({ difficulty: d }),
  respinsLeft: RESPIN_BUDGET.normal,

  spendRespin: () => {
    const { respinsLeft } = get()
    if (respinsLeft <= 0) return
    set({
      respinsLeft: Number.isFinite(respinsLeft) ? respinsLeft - 1 : respinsLeft,
      currentSpin: null,
    })
  },

  clearSpin: () => set({ currentSpin: null }),

  // ── Formation ──────────────────────────────────────────────────────────────
  selectedFormation: null,
  selectFormation: (name) => {
    const formation = getFormation(name)
    if (!formation) return

    const draftSlots: DraftSlot[] = formation.slots.map((slot) => ({
      slotId: slot.id,
      position: slot.position,
      player: null,
      clubSeason: null,
    }))

    set({
      selectedFormation: formation,
      draftSlots,
      respinsLeft: RESPIN_BUDGET[get().difficulty],
      phase: 'drafting',
    })
  },

  // ── Draft ──────────────────────────────────────────────────────────────────
  draftSlots: [],
  currentSpin: null,

  setCurrentSpin: (cs) => set({ currentSpin: cs }),

  draftPlayerToSlot: (playerId, slotId) => {
    const { currentSpin, draftSlots } = get()
    if (!currentSpin) return

    const player = currentSpin.players.find((p) => p.id === playerId)
    if (!player) return

    const idx = draftSlots.findIndex((s) => s.slotId === slotId)
    if (idx === -1) return
    if (draftSlots[idx].player !== null) return
    if (!isEligibleFor(player, draftSlots[idx].position)) return
    if (draftSlots.some((s) => s.player?.id === playerId)) return

    const updatedSlots = draftSlots.map((slot, i) =>
      i === idx ? { ...slot, player, clubSeason: currentSpin } : slot
    )
    const isDone = updatedSlots.every((s) => s.player !== null)

    set({
      draftSlots: updatedSlots,
      currentSpin: null,
      phase: isDone ? 'reordering' : 'drafting',
    })
  },

  isDraftComplete: () => {
    const { draftSlots } = get()
    return draftSlots.length === 11 && draftSlots.every((s) => s.player !== null)
  },

  // ── Position swap ──────────────────────────────────────────────────────────
  swapPositions: (slotIdA, slotIdB) => {
    const { draftSlots } = get()
    const idxA = draftSlots.findIndex((s) => s.slotId === slotIdA)
    const idxB = draftSlots.findIndex((s) => s.slotId === slotIdB)
    if (idxA === -1 || idxB === -1) return

    const a = draftSlots[idxA]
    const b = draftSlots[idxB]
    // Both players (when present) must be able to play the other slot
    if (a.player && !isEligibleFor(a.player, b.position)) return
    if (b.player && !isEligibleFor(b.player, a.position)) return

    const updated = [...draftSlots]
    updated[idxA] = { ...a, player: b.player, clubSeason: b.clubSeason }
    updated[idxB] = { ...b, player: a.player, clubSeason: a.clubSeason }

    set({ draftSlots: updated })
  },

  // ── Simulation ─────────────────────────────────────────────────────────────
  simulationResult: null,
  setSimulationResult: (result) => set({ simulationResult: result, phase: 'results' }),

  // ── Reset ──────────────────────────────────────────────────────────────────
  resetGame: () =>
    set({
      phase: 'formation',
      difficulty: 'normal',
      respinsLeft: RESPIN_BUDGET.normal,
      selectedFormation: null,
      draftSlots: [],
      currentSpin: null,
      simulationResult: null,
    }),
}))
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/gameStore.test.ts`
Expected: PASS. (The swap-guard test passes because GK↔ST both fail eligibility.)

Note: `npx tsc --noEmit` will now FAIL — `DraftScreen.tsx` and `DraftProgress.tsx` still reference `currentSlotIndex`/`draftPlayer`. That is expected mid-plan; Task 7 fixes the UI. Do not run the typecheck as a gate until Task 7.

- [ ] **Step 5: Commit**

```bash
git add src/store/gameStore.ts tests/gameStore.test.ts
git commit -m "feat: store rework - difficulty, respins, slot-targeted drafting, eligibility-guarded swaps"
```

---

### Task 5: Team strength by slot position

**Files:**
- Modify: `src/lib/simulation.ts:17-54` (`calculateTeamStrength`)
- Modify: `src/components/reorder/SquadSummary.tsx:13-19`
- Test: `tests/simulation.test.ts`

**Interfaces:**
- Consumes: `DraftSlot`, `POSITION_GROUPS`.
- Produces: `calculateTeamStrength(draftSlots)` buckets by `slot.position` (the position the player occupies), not the player's natural position. Signature unchanged.

- [ ] **Step 1: Write the failing test `tests/simulation.test.ts`**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/simulation.test.ts`
Expected: FAIL on the bucketing test — current code buckets the 99-rated CM into midfield.

- [ ] **Step 3: Update `calculateTeamStrength` in `src/lib/simulation.ts`**

Replace the entire `calculateTeamStrength` function with:

```ts
export function calculateTeamStrength(draftSlots: DraftSlot[]): TeamStrength {
  const filled = draftSlots.filter((s) => s.player !== null)

  // Bucket by the SLOT a player occupies, not his natural position —
  // eligibility allows cross-group placements (e.g. a CM playing LW).
  const bySlotGroup = (group: 'GK' | 'DEF' | 'MID' | 'ATT') =>
    filled.filter((s) => POSITION_GROUPS[s.position] === group).map((s) => s.player!)

  const gkPlayers  = bySlotGroup('GK')
  const defPlayers = bySlotGroup('DEF')
  const midPlayers = bySlotGroup('MID')
  const attPlayers = bySlotGroup('ATT')

  const avg = (arr: Player[]) =>
    arr.length ? arr.reduce((s, p) => s + p.rating, 0) / arr.length : 0

  const gkRating  = avg(gkPlayers)
  const defRating = avg(defPlayers)
  const midRating = avg(midPlayers)
  const attRating = avg(attPlayers)

  // Defense = GK (weighted 1.3) + outfield defenders (weighted 1.0)
  const defenseRating =
    gkPlayers.length && defPlayers.length
      ? (gkRating * 1.3 + defRating * defPlayers.length) / (1.3 + defPlayers.length)
      : avg([...gkPlayers, ...defPlayers])

  // Attack = straight avg of attacking players
  const attackRating = attRating

  // Midfield modifies both ends — tracked separately, used as modifier
  const midfieldRating = midRating

  // Overall: weighted composite
  const overall = defenseRating * 0.33 + midfieldRating * 0.33 + attackRating * 0.34

  return {
    overall: Math.round(overall * 10) / 10,
    attack: Math.round(attackRating * 10) / 10,
    defense: Math.round(defenseRating * 10) / 10,
    midfield: Math.round(midfieldRating * 10) / 10,
  }
}
```

Also add `Player` to the type imports at the top of `simulation.ts` (it now appears in the `avg` signature):

```ts
import type {
  DraftSlot,
  ClubSeason,
  MatchResult,
  MatchStage,
  TeamStrength,
  SimulationResult,
  Player,
} from '@/types/game'
```

- [ ] **Step 4: Update `SquadSummary.tsx` the same way**

Replace lines 13–19 with:

```ts
  const filled = draftSlots.filter((s) => s.player !== null)
  const players = filled.map((s) => s.player!) 

  const byGroup = {
    DEF: filled.filter((s) => POSITION_GROUPS[s.position] === 'DEF').map((s) => s.player!.rating),
    MID: filled.filter((s) => POSITION_GROUPS[s.position] === 'MID').map((s) => s.player!.rating),
    ATT: filled.filter((s) => POSITION_GROUPS[s.position] === 'ATT').map((s) => s.player!.rating),
  }
```

(`overall` keeps using `players.map((p) => p.rating)`.)

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (all suites).

- [ ] **Step 6: Commit**

```bash
git add src/lib/simulation.ts src/components/reorder/SquadSummary.tsx tests/simulation.test.ts
git commit -m "feat: team strength buckets players by occupied slot position"
```

---

### Task 6: Difficulty selector on the formation screen

**Files:**
- Modify: `src/components/formation/FormationPicker.tsx`

**Interfaces:**
- Consumes: `difficulty`, `setDifficulty` from the store (Task 4).
- Produces: user-facing difficulty control; no new exports.

- [ ] **Step 1: Add the selector to `FormationPicker.tsx`**

Add to the store reads inside `FormationPicker()` (after line 148):

```tsx
  const difficulty = useGameStore((s) => s.difficulty)
  const setDifficulty = useGameStore((s) => s.setDifficulty)
```

Add this constant above the component (module scope):

```tsx
const DIFFICULTIES = [
  { id: 'easy',   label: 'Easy',   hint: '∞ re-spins' },
  { id: 'normal', label: 'Normal', hint: '3 re-spins' },
  { id: 'hard',   label: 'Hard',   hint: 'No re-spins' },
] as const
```

Insert between the Formation Grid and the CTA Button (after the grid's closing `</motion.div>`, before the CTA `<motion.div>`):

```tsx
      {/* Difficulty selector */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="mt-8 flex flex-col items-center gap-3"
      >
        <span className="text-xs text-zinc-600 uppercase tracking-[0.2em] font-semibold">
          Difficulty
        </span>
        <div className="flex rounded-xl border border-zinc-700/60 bg-zinc-900/50 p-1 gap-1">
          {DIFFICULTIES.map((d) => (
            <button
              key={d.id}
              onClick={() => setDifficulty(d.id)}
              className={`
                px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer
                ${difficulty === d.id
                  ? 'bg-white text-zinc-950'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }
              `}
            >
              <span className="block">{d.label}</span>
              <span className={`block text-[10px] font-normal ${difficulty === d.id ? 'text-zinc-600' : 'text-zinc-600'}`}>
                {d.hint}
              </span>
            </button>
          ))}
        </div>
      </motion.div>
```

- [ ] **Step 2: Visual check**

Run the dev server (`.claude/launch.json` name `dev`), load `http://localhost:3000`. Expected: the three-way selector renders between the formation grid and the CTA; Normal is pre-selected; clicking switches selection.

- [ ] **Step 3: Commit**

```bash
git add src/components/formation/FormationPicker.tsx
git commit -m "feat: difficulty selector on formation screen"
```

---

### Task 7: Draft UI rework — spin first, place anywhere eligible

**Files:**
- Modify: `src/components/draft/DraftScreen.tsx` (full rewrite)
- Modify: `src/components/draft/PlayerList.tsx` (full rewrite)
- Modify: `src/components/draft/PlayerCard.tsx` (full rewrite)
- Modify: `src/components/draft/DraftProgress.tsx` (drop `currentSlotIndex`)
- Create: `src/components/draft/SlotChooser.tsx`
- `src/components/draft/SlotMachine.tsx` is unchanged.

**Interfaces:**
- Consumes: store API from Task 4; `getEligiblePositions`/`isEligibleFor` from Task 2.
- Produces: the complete new draft experience. After this task `npx tsc --noEmit` must pass again.

- [ ] **Step 1: Rewrite `PlayerCard.tsx`**

```tsx
'use client'
import { motion } from 'framer-motion'
import type { Player } from '@/types/game'
import { POSITION_LABELS, ratingColor } from '@/lib/positionUtils'
import { getEligiblePositions } from '@/lib/eligibility'

export type PickState = 'pickable' | 'ineligible' | 'taken'

type Props = {
  player: Player
  pickState: PickState
  onPick: (id: string) => void
}

export default function PlayerCard({ player, pickState, onPick }: Props) {
  const pickable = pickState === 'pickable'
  const eligible = getEligiblePositions(player)

  return (
    <motion.button
      whileHover={pickable ? { x: 4, backgroundColor: 'rgba(255,255,255,0.06)' } : {}}
      whileTap={pickable ? { scale: 0.98 } : {}}
      onClick={() => pickable && onPick(player.id)}
      disabled={!pickable}
      className={`
        w-full flex items-center gap-4 px-4 py-3 rounded-xl border text-left transition-colors
        ${pickable
          ? 'border-zinc-600 bg-zinc-800/60 hover:border-white/40 cursor-pointer'
          : 'border-zinc-800 opacity-40 cursor-not-allowed bg-transparent'
        }
      `}
    >
      {/* Pickable indicator */}
      <div
        className="w-1.5 self-stretch rounded-full flex-shrink-0"
        style={{ background: pickable ? 'white' : 'transparent' }}
      />

      {/* Rating badge */}
      <div className={`w-10 h-10 rounded-lg border flex items-center justify-center font-bold text-sm flex-shrink-0 ${ratingColor(player.rating)}`}>
        {player.rating}
      </div>

      {/* Player info */}
      <div className="flex-1 min-w-0">
        <p className="text-white font-semibold text-sm truncate">{player.name}</p>
        <p className="text-zinc-500 text-xs">{POSITION_LABELS[player.position]} · {player.nationality}</p>
      </div>

      {/* CL appearances */}
      <div className="text-zinc-500 text-xs flex-shrink-0">
        {player.cl_appearances} apps
      </div>

      {/* Eligible position badges / status tag */}
      {pickState === 'taken' ? (
        <div className="text-xs font-mono px-2 py-0.5 rounded border flex-shrink-0 text-zinc-500 border-zinc-700">
          Drafted
        </div>
      ) : pickState === 'ineligible' ? (
        <div className="text-xs px-2 py-0.5 rounded border flex-shrink-0 text-zinc-600 border-zinc-800">
          No open slot
        </div>
      ) : (
        <div className="flex gap-1 flex-shrink-0">
          {eligible.map((pos) => (
            <span key={pos} className="text-xs font-mono px-1.5 py-0.5 rounded border text-white border-white/30 bg-white/10">
              {pos}
            </span>
          ))}
        </div>
      )}
    </motion.button>
  )
}
```

- [ ] **Step 2: Rewrite `PlayerList.tsx`**

```tsx
'use client'
import { useMemo } from 'react'
import type { ClubSeason, Position } from '@/types/game'
import PlayerCard, { type PickState } from './PlayerCard'
import { getEligiblePositions } from '@/lib/eligibility'

type Props = {
  clubSeason: ClubSeason
  emptyPositions: Position[]        // positions of the still-empty slots
  draftedPlayerIds: Set<string>
  onPick: (playerId: string) => void
}

export default function PlayerList({ clubSeason, emptyPositions, draftedPlayerIds, onPick }: Props) {
  const rows = useMemo(() => {
    const emptySet = new Set(emptyPositions)
    const withState = clubSeason.players.map((player) => {
      const state: PickState = draftedPlayerIds.has(player.id)
        ? 'taken'
        : getEligiblePositions(player).some((pos) => emptySet.has(pos))
          ? 'pickable'
          : 'ineligible'
      return { player, state }
    })
    const order: Record<PickState, number> = { pickable: 0, ineligible: 1, taken: 2 }
    return withState.sort((a, b) => {
      if (order[a.state] !== order[b.state]) return order[a.state] - order[b.state]
      return b.player.rating - a.player.rating
    })
  }, [clubSeason.players, emptyPositions, draftedPlayerIds])

  return (
    <div className="flex flex-col gap-2 w-full max-w-md max-h-[50vh] overflow-y-auto pr-1">
      {rows.map(({ player, state }) => (
        <PlayerCard key={player.id} player={player} pickState={state} onPick={onPick} />
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Create `SlotChooser.tsx`**

```tsx
'use client'
import { motion } from 'framer-motion'
import type { DraftSlot, Player } from '@/types/game'
import { POSITION_LABELS, ratingColor } from '@/lib/positionUtils'
import { isEligibleFor } from '@/lib/eligibility'

type Props = {
  player: Player
  draftSlots: DraftSlot[]
  onChoose: (slotId: string) => void
  onCancel: () => void
}

export default function SlotChooser({ player, draftSlots, onChoose, onCancel }: Props) {
  const options = draftSlots.filter(
    (s) => s.player === null && isEligibleFor(player, s.position)
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="w-full max-w-md flex flex-col items-center gap-3"
    >
      {/* Who's being placed */}
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-lg border flex items-center justify-center font-bold text-sm ${ratingColor(player.rating)}`}>
          {player.rating}
        </div>
        <p className="text-white font-semibold">{player.name}</p>
      </div>
      <p className="text-zinc-400 text-sm">Where should he play?</p>

      {/* Eligible empty slots */}
      <div className="flex flex-wrap justify-center gap-2 w-full">
        {options.map((slot) => (
          <motion.button
            key={slot.slotId}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onChoose(slot.slotId)}
            className="px-5 py-3 rounded-xl border border-zinc-600 bg-zinc-800/60 hover:border-white/50 cursor-pointer flex flex-col items-center min-w-[96px]"
          >
            <span className="text-white font-bold text-sm font-mono">{slot.position}</span>
            <span className="text-zinc-500 text-xs">{POSITION_LABELS[slot.position]}</span>
          </motion.button>
        ))}
      </div>

      <button
        onClick={onCancel}
        className="text-zinc-500 text-xs underline underline-offset-4 hover:text-zinc-300 cursor-pointer mt-1"
      >
        ← Back to squad
      </button>
    </motion.div>
  )
}
```

- [ ] **Step 4: Update `DraftProgress.tsx` (no current slot anymore)**

```tsx
'use client'
import type { DraftSlot } from '@/types/game'
import { ratingColor } from '@/lib/positionUtils'

type Props = {
  slots: DraftSlot[]
}

export default function DraftProgress({ slots }: Props) {
  return (
    <div className="flex flex-wrap gap-2 justify-center w-full max-w-xl">
      {slots.map((slot) => {
        const isDone = slot.player !== null
        return (
          <div
            key={slot.slotId}
            className={`
              flex flex-col items-center justify-center rounded-lg border px-3 py-2 min-w-[72px] text-center
              ${isDone ? 'border-zinc-600 bg-zinc-800' : 'border-zinc-800 bg-transparent'}
            `}
          >
            <p className={`text-xs font-mono font-bold ${isDone ? 'text-zinc-400' : 'text-zinc-700'}`}>
              {slot.position}
            </p>
            {isDone && slot.player ? (
              <>
                <p className="text-white text-xs font-semibold truncate max-w-[80px]">{slot.player.name.split(' ').at(-1)}</p>
                <p className={`text-xs font-bold ${ratingColor(slot.player.rating).split(' ')[0]}`}>{slot.player.rating}</p>
              </>
            ) : (
              <p className="text-xs mt-0.5 text-zinc-700">—</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 5: Rewrite `DraftScreen.tsx`**

```tsx
'use client'
import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'
import { getEligiblePositions } from '@/lib/eligibility'
import type { ClubSeason, Player } from '@/types/game'
import SlotMachine from './SlotMachine'
import PlayerList from './PlayerList'
import SlotChooser from './SlotChooser'
import DraftProgress from './DraftProgress'

export default function DraftScreen() {
  const {
    draftSlots,
    setCurrentSpin,
    draftPlayerToSlot,
    respinsLeft,
    spendRespin,
    clearSpin,
  } = useGameStore()

  const [landedCS, setLandedCS] = useState<ClubSeason | null>(null)
  const [chosenPlayer, setChosenPlayer] = useState<Player | null>(null)
  const [machineKey, setMachineKey] = useState(0)

  const filledCount = draftSlots.filter((s) => s.player !== null).length

  const draftedPlayerIds = useMemo(
    () => new Set(draftSlots.filter((s) => s.player !== null).map((s) => s.player!.id)),
    [draftSlots]
  )

  const emptyPositions = useMemo(
    () => draftSlots.filter((s) => s.player === null).map((s) => s.position),
    [draftSlots]
  )

  // Dead spin: nobody in the landed squad can fill any open slot
  const isDeadSpin = useMemo(() => {
    if (!landedCS) return false
    const emptySet = new Set(emptyPositions)
    return !landedCS.players.some(
      (p) =>
        !draftedPlayerIds.has(p.id) &&
        getEligiblePositions(p).some((pos) => emptySet.has(pos))
    )
  }, [landedCS, emptyPositions, draftedPlayerIds])

  const resetMachine = () => {
    setLandedCS(null)
    setChosenPlayer(null)
    setMachineKey((k) => k + 1)
  }

  const handleLanded = (cs: ClubSeason) => {
    setLandedCS(cs)
    setCurrentSpin(cs)
  }

  const handlePickPlayer = (playerId: string) => {
    const player = landedCS?.players.find((p) => p.id === playerId)
    if (player) setChosenPlayer(player)
  }

  const handleChooseSlot = (slotId: string) => {
    if (!chosenPlayer) return
    draftPlayerToSlot(chosenPlayer.id, slotId)
    resetMachine()
  }

  const handleRespin = () => {
    spendRespin()
    resetMachine()
  }

  const handleDeadSpin = () => {
    clearSpin()
    resetMachine()
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center px-4 py-8 gap-6">

      {/* Header */}
      <div className="flex items-center justify-between w-full max-w-md">
        <h1 className="text-white font-bold text-2xl tracking-tight">13–0</h1>
        <p className="text-zinc-500 text-sm font-mono">
          {filledCount} / {draftSlots.length} drafted
        </p>
      </div>

      {/* Prompt */}
      <div className="text-center">
        <p className="text-zinc-400 text-xs uppercase tracking-widest mb-1">Drafting</p>
        <p className="text-white font-bold text-3xl">
          {landedCS ? landedCS.club : 'Spin for a club'}
        </p>
        <p className="text-zinc-600 text-xs font-mono mt-1">
          {landedCS ? `${landedCS.season} · ${landedCS.country}` : `${draftSlots.length - filledCount} slots to fill`}
        </p>
      </div>

      {/* Slot machine — hidden once we're placing a player */}
      {!chosenPlayer && (
        <SlotMachine key={machineKey} onLanded={handleLanded} disabled={!!landedCS} />
      )}

      {/* After landing: dead spin notice OR squad list OR slot chooser */}
      <AnimatePresence mode="wait">
        {landedCS && isDeadSpin && (
          <motion.div
            key="dead-spin"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="flex flex-col items-center gap-3"
          >
            <p className="text-zinc-400 text-sm text-center">
              No one at <span className="text-white font-semibold">{landedCS.club}</span> can
              fill your open slots — free re-spin.
            </p>
            <button
              onClick={handleDeadSpin}
              className="px-8 py-3 rounded-xl bg-white text-zinc-950 font-bold tracking-wide cursor-pointer hover:bg-zinc-100 active:scale-95 transition-all"
            >
              Spin again (free)
            </button>
          </motion.div>
        )}

        {landedCS && !isDeadSpin && !chosenPlayer && (
          <motion.div
            key="squad"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="w-full flex flex-col items-center gap-3"
          >
            <p className="text-zinc-400 text-sm">
              Pick a player for one of your open slots
            </p>

            <PlayerList
              clubSeason={landedCS}
              emptyPositions={emptyPositions}
              draftedPlayerIds={draftedPlayerIds}
              onPick={handlePickPlayer}
            />

            {/* Optional re-spin */}
            {respinsLeft > 0 && (
              <button
                onClick={handleRespin}
                className="text-zinc-400 text-xs underline underline-offset-4 hover:text-white cursor-pointer"
              >
                Re-spin ({Number.isFinite(respinsLeft) ? `${respinsLeft} left` : '∞'})
              </button>
            )}
          </motion.div>
        )}

        {chosenPlayer && (
          <SlotChooser
            key="slot-chooser"
            player={chosenPlayer}
            draftSlots={draftSlots}
            onChoose={handleChooseSlot}
            onCancel={() => setChosenPlayer(null)}
          />
        )}
      </AnimatePresence>

      {/* Draft progress tracker */}
      <div className="mt-auto pt-4 w-full flex flex-col items-center gap-2">
        <p className="text-zinc-600 text-xs uppercase tracking-widest">Your XI</p>
        <DraftProgress slots={draftSlots} />
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Typecheck the whole project**

Run: `npx tsc --noEmit`
Expected: PASS — no remaining references to `currentSlotIndex`/`draftPlayer`. If anything else references them, fix it now.

- [ ] **Step 7: Run all tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 8: Manual verify in the browser**

Dev server → new game → pick difficulty Normal → lock a formation:
1. Spin → club lands → full squad renders; players who can't fill any open slot are greyed with "No open slot"; pickable players show their eligible-position badges.
2. Pick a player → slot chooser lists only his eligible empty slots → choose → he appears in Your XI; machine resets.
3. "Re-spin (3 left)" shows under the squad; using it decrements the count and spins fresh.
4. Fill all 11 → phase advances to squad review.

- [ ] **Step 9: Commit**

```bash
git add src/components/draft
git commit -m "feat: spin-first draft flow with eligibility and slot chooser"
```

---

### Task 8: Reorder screen respects eligibility

**Files:**
- Modify: `src/components/reorder/PitchView.tsx`
- Modify: `src/components/reorder/PlayerNode.tsx`

(The store-side guard landed in Task 4 — this task is the UI affordance.)

- [ ] **Step 1: Add a `dimmed` prop to `PlayerNode.tsx`**

Add to Props:

```ts
type Props = {
  slot: DraftSlot
  x: number
  y: number
  isSelected: boolean
  dimmed?: boolean   // not a valid swap target for the current selection
  onTap: () => void
}
```

In the component signature add `dimmed = false`, and change the root `motion.button`:

```tsx
    <motion.button
      onClick={onTap}
      animate={isSelected ? { scale: 1.12, opacity: 1 } : { scale: 1, opacity: dimmed ? 0.35 : 1 }}
      whileTap={dimmed ? {} : { scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      style={{ left: `${x}%`, top: `${y}%` }}
      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 z-10 select-none cursor-pointer"
    >
```

- [ ] **Step 2: Compute valid swap targets in `PitchView.tsx`**

Add the import:

```ts
import { isEligibleFor } from '@/lib/eligibility'
```

Inside the component, before the return:

```ts
  const selectedSlot = draftSlots.find((s) => s.slotId === selectedSlotId) ?? null

  const canSwapWith = (slotId: string): boolean => {
    if (!selectedSlot) return true
    if (slotId === selectedSlot.slotId) return true
    const target = draftSlots.find((s) => s.slotId === slotId)
    if (!target) return false
    if (selectedSlot.player && !isEligibleFor(selectedSlot.player, target.position)) return false
    if (target.player && !isEligibleFor(target.player, selectedSlot.position)) return false
    return true
  }
```

Update `handleTap` to ignore invalid targets:

```ts
  const handleTap = (slotId: string) => {
    if (!selectedSlotId) {
      setSelectedSlotId(slotId)
      return
    }
    if (selectedSlotId === slotId) {
      setSelectedSlotId(null)
      return
    }
    if (!canSwapWith(slotId)) return
    swapPositions(selectedSlotId, slotId)
    setSelectedSlotId(null)
  }
```

And pass the prop in the render:

```tsx
          <PlayerNode
            key={slot.slotId}
            slot={slot}
            x={posSlot.x}
            y={posSlot.y}
            isSelected={selectedSlotId === slot.slotId}
            dimmed={!!selectedSlotId && !canSwapWith(slot.slotId)}
            onTap={() => handleTap(slot.slotId)}
          />
```

Update the swap hint text (bottom overlay) to:

```tsx
          Tap a highlighted player to swap · dimmed players can't play that position
```

- [ ] **Step 3: Typecheck + tests**

Run: `npx tsc --noEmit && npm test`
Expected: both PASS.

- [ ] **Step 4: Manual verify**

Complete a draft, reach squad review, tap a player: ineligible swap targets dim; tapping a dimmed node does nothing; a legal swap (e.g. two CBs) still works.

- [ ] **Step 5: Commit**

```bash
git add src/components/reorder/PitchView.tsx src/components/reorder/PlayerNode.tsx
git commit -m "feat: reorder swaps restricted to eligible positions"
```

---

### Task 9: End-to-end verification

**Files:** none (verification only)

- [ ] **Step 1: Full gate**

Run: `npx tsc --noEmit && npm test && npm run build`
Expected: all PASS.

- [ ] **Step 2: Browser click-through**

Fresh page → verify in order:
1. Formation screen shows difficulty selector; pick **Hard**, lock 4-3-3.
2. Spin. Squad list: at least one player greyed "No open slot" is impossible to click; a star with curated alts shows multiple position badges (spin until you land a big club if needed).
3. No re-spin link is offered on Hard (except a dead spin, which offers the free one).
4. Draft all 11. Confirm the slot chooser appears on every pick, even single-option ones.
5. Squad review: OVR reflects slot-based grouping; ineligible swaps dim.
6. Simulate → loading screen cycles → results phase reached ("coming soon" placeholder). Console shows `simulationResult` with 6–13 matches and a consistent record.

- [ ] **Step 3: Restart with Easy and confirm `Re-spin (∞)` renders and never decrements.**

- [ ] **Step 4: Final commit (if any fixes were made)**

```bash
git add -A
git commit -m "fix: e2e polish for spin-first draft"
```
