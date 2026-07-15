# Phase 5: Results Experience — Design

**Date:** 2026-07-15
**Status:** Approved by user

## Problem

The game currently ends at a "results — coming soon" placeholder. Phase 5 builds
the payoff: a staged, dramatic reveal of the simulated campaign, a real group
table, a knockout bracket visual, per-player goals/assists, and a final summary
screen with replay.

Sharing is explicitly **Phase 6** — not built here.

## 1. Simulation enrichment (`src/lib/simulation.ts`, `src/types/game.ts`)

All simulation stays in pure functions; no React/Zustand imports.

### 1.1 Full group simulation

- The group is 4 teams: you + the 3 generated opponents. Simulate the full
  double round-robin: 12 matches total — your existing 6, plus the 6 matches
  the opponents play among themselves (each pair meets home and away).
- Opponent-vs-opponent matches reuse the existing xG/Poisson machinery, using
  each opponent's attack/defense ratings, with the same home-advantage bonus
  (+4 attack / +3 defense for the home side).
- Standings: points (3/1/0), tiebreak by goal difference, then goals for,
  then team rating (descending) as the final deterministic tiebreak.
- **Qualification rule: finish in the top 2 of the table.** This REPLACES the
  current "fewer than 4 points" elimination rule. `outcome: 'group_exit'`
  means finishing 3rd or 4th. The table and your fate can never disagree.
- Your 6 group matches are generated exactly as today (same opponents, same
  home/away schedule, same MatchResult entries).

### 1.2 Goal & assist attribution

For every goal **you** score in any match (group + knockout + final):

- **Scorer**: one of your 10 outfield starters, picked by weighted random.
  Weight = position-group base × rating factor:
  - ATT slots: base 12; MID slots: base 5 (CAM-type natural position adds
    nothing extra — slot group is what counts); DEF slots: base 1; GK: base 0
    (a GK never scores).
  - Rating factor: `(player.rating / 80)²` — better players score more.
- **Assist**: ~70% of goals have one. The assister is any starter other than
  the scorer, weighted: MID slots base 8, ATT slots base 6, DEF slots base 2,
  GK base 0.5 (rating factor applies). No self-assists.
- Stored on each match as `goals: MatchGoal[]` where
  `MatchGoal = { scorerId: string; assistId: string | null }`, ordered.
  Ids are drafted player ids. Opponent goals are NOT attributed (no opponent
  scorer names — out of scope).

### 1.3 Type additions (`src/types/game.ts`)

```ts
export type MatchGoal = { scorerId: string; assistId: string | null }

// MatchResult gains:
//   goals: MatchGoal[]        // your goals, in order; length === yourGoals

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

// SimulationResult gains:
//   groupTable: GroupTableRow[]      // sorted, 4 rows
//   playerStats: PlayerSeasonStats[] // one per drafted player, sorted by
//                                    // goals desc, then assists desc
```

`is13and0` is unchanged: 13 matches, all won inside 90 minutes.
`runSimulation(draftSlots)` signature is unchanged.

## 2. Staged reveal (`src/components/results/ResultsScreen.tsx`)

Replaces the placeholder for `phase === 'results'`. SimulateScreen's loading
moment stays as the lead-in and still stores the result via
`setSimulationResult`.

A reveal state machine advances through steps automatically (~1–1.5s per
beat, framer-motion transitions). **Any tap/click anywhere skips the whole
reveal and jumps to the final summary.**

1. **Group stage**: your 6 group results tick in one row at a time
   (opponent, score, W/D/L color accent).
2. **Group table**: the 4-row table slides in, your row highlighted, sorted
   final standings. Verdict beat: "Through to the knockouts" — or, on a group exit, the
   reveal skips the bracket and goes straight to the verdict splash (step 4).
3. **Knockout bracket**: a vertical bracket of your path only —
   R16 → QF → SF → Final. Each round reveals with a suspense beat: both leg
   scores, aggregate, ET/pens markers where they happened. The bracket stops
   where your run stopped.
4. **Verdict splash**:
   - `is13and0` → distinct golden **PERFECT SEASON · 13–0** celebration,
     visually louder than anything else in the game.
   - Champion (but not perfect) → champions treatment (trophy, "CHAMPIONS OF
     EUROPE"), no gold-perfect styling.
   - Eliminated → understated verdict naming the stage
     ("OUT IN THE SEMI-FINALS", "OUT AT THE GROUP STAGE").

After the splash, the screen settles into the scrollable final summary (the
splash condenses into the summary header).

## 3. Final summary (same screen, scrollable)

Top to bottom:

1. **Verdict header** (condensed splash) + record strip: W-D-L, GF–GA,
   team OVR.
2. **Golden Boot**: top 3 of `playerStats` by goals (assists shown alongside;
   assists desc breaks ties). Skip players with 0 goals; if fewer than 3
   scored, show only those who did.
3. **XI recap**: formation name + all 11 players — name, rating, club-season,
   position slot, and G/A totals.
4. **Group table** (static repeat of the reveal table).
5. **Knockout bracket** (static repeat of your path — only when you reached
   the knockouts).
6. **Full match list**: every match — stage label, opponent club-season,
   score, ET/pens/aggregate-out markers. Tapping a match expands it to show
   its scorers ("Ronaldo (Messi)" style rows, one per goal).
7. **Play Again** button → `resetGame()` → formation screen.
   (Note: `resetGame` currently resets difficulty to Normal — accepted.)

## 4. Components (`src/components/results/`)

| File | Responsibility |
|---|---|
| `ResultsScreen.tsx` | reveal state machine, skip handling, layout |
| `GroupTable.tsx` | 4-row standings table (used in reveal + summary) |
| `KnockoutBracket.tsx` | your-path bracket with per-round reveal states |
| `VerdictSplash.tsx` | perfect / champion / eliminated treatments |
| `GoldenBoot.tsx` | top-3 scorers panel |
| `XIRecap.tsx` | formation + 11 players with G/A |
| `MatchList.tsx` | expandable match rows with scorers |

`src/app/page.tsx`: `phase === 'results'` renders `ResultsScreen`.
`ResultsScreen` guards against a null `simulationResult` (renders nothing /
resets) so a direct load can't crash.

Visual language: existing dark zinc palette + framer-motion; the only new
color statement is the golden perfect-season treatment.

## 5. Testing (vitest, `tests/`)

Simulation enrichment is fully unit-tested:

- Group table: always 4 rows; every team played 6; total points across the
  table equals `3×wins + 1×draws` summed over 12 matches; GF total equals GA
  total; your row's W/D/L/GF/GA match your 6 group MatchResults.
- Qualification: `outcome === 'group_exit'` ⇔ your row finishes 3rd/4th;
  knockout matches exist ⇔ you finished top 2.
- Attribution: every match has `goals.length === yourGoals`; every scorerId
  belongs to a drafted outfield player (never the GK); no goal has
  `assistId === scorerId`; `playerStats` totals equal the sum of match goals.
- Existing invariants keep passing (record sums, match counts, `is13and0`).

UI verified in the browser (staged reveal, skip, table, bracket, golden boot,
expandable matches, play again) at the end of the phase.

## Out of scope

- Sharing (Phase 6).
- Opponent goal scorers / opponent lineups.
- Full 16-team bracket (only your path is drawn).
- Persistence of past runs.
