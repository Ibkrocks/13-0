# Wide Slots: Wingbacks + Wide-Mid Curation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the LM/RM scarcity: back-three wide slots become wingback slots (LWB/RWB) that fullbacks and wide-mids can fill, and a targeted curation pass gives genuine career wide-midfielders LM/RM eligibility for the strict wide-mid slots.

**Architecture:** A slot-side acceptance layer (`SLOT_ACCEPTS` map + `isEligibleForSlot`) in the existing pure eligibility module; `LWB`/`RWB` join the `Position` union as slot-only positions grouped as DEF; 3-4-3 and 3-5-2 wide slots re-typed; every slot-context call site switches from exact-position to acceptance-based checks. Wide-mid realism stays in player data via curation.

**Tech Stack:** Next.js 16 / React 19 / TypeScript / Zustand 5 / Vitest.

**Spec:** `docs/superpowers/specs/2026-07-16-wide-slots-eligibility-design.md`

## Global Constraints

- `LWB`/`RWB` are slot-only: no player in `data/players.json` carries them naturally and `data/altPositions.json` never uses them (the existing `VALID_POSITIONS` list in `tests/altPositionsData.test.ts` must stay WITHOUT LWB/RWB so it keeps enforcing this).
- `SLOT_ACCEPTS`: LWB → `['LWB', 'LB', 'LM']`, RWB → `['RWB', 'RB', 'RM']`; every other position accepts exactly itself. Wingers (LW/RW) are NOT accepted in wingback slots.
- `POSITION_GROUPS`: LWB → `'DEF'`, RWB → `'DEF'`. `POSITION_LABELS`: `'Left Wing-Back'` / `'Right Wing-Back'`.
- Wide-mid (LM/RM) slots stay strict — only players whose career positions include LM/RM.
- Curation floors: ≥ 90 LM-eligible and ≥ 90 RM-eligible players dataset-wide; ≤ 6 club-seasons without an LM-eligible player and ≤ 6 without an RM-eligible player. Honesty outranks coverage: if a floor is not honestly reachable, STOP and surface it — never invent positions. Pure wingers (Messi, Ronaldo, Robben types) never get LM/RM tags.
- Existing altPositions validation stays binding: real ids, 1–3 valid positions per entry, no natural-position duplicates, GK isolation.
- Player-side `getEligiblePositions` semantics unchanged. Pure lib code (`src/lib/*`) must not import React or Zustand.

---

### Task 1: Slot-position layer — LWB/RWB types + acceptance map

**Files:**
- Modify: `src/types/game.ts:5-9` (Position union)
- Modify: `src/lib/positionUtils.ts:3-23` (POSITION_LABELS, POSITION_GROUPS)
- Modify: `src/lib/eligibility.ts` (add SLOT_ACCEPTS + isEligibleForSlot)
- Test: `tests/eligibility.test.ts` (append)

**Interfaces:**
- Consumes: existing `getEligiblePositions(player)` (unchanged).
- Produces (Task 2 depends on these exact names):
  - `Position` union now includes `'LWB' | 'RWB'`
  - `SLOT_ACCEPTS: Record<Position, Position[]>` exported from `@/lib/eligibility`
  - `isEligibleForSlot(player: Player, slotPosition: Position): boolean` exported from `@/lib/eligibility`

- [ ] **Step 1: Write the failing tests — append to `tests/eligibility.test.ts`**

The file already has `mkPlayer(id, position)` returning a `Player`. First verify a real curated id to use in the alt-position test:

Run: `node -e "const a=require('./data/altPositions.json'); for (const [id, alts] of Object.entries(a)) if (alts.includes('RM')) { console.log(id, alts); break }"`

Use the printed id in the fourth test below (the plan assumes `bayern-2013-14-schweinsteiger` with an RM alt — substitute whatever the command prints, with that player's natural position from `data/players.json`).

```ts
import { getEligiblePositions, isEligibleFor, isEligibleForSlot, SLOT_ACCEPTS } from '@/lib/eligibility'
```

(extend the existing import line), then append:

```ts
describe('SLOT_ACCEPTS', () => {
  it('wingback slots accept the fullback and wide-mid of their side only', () => {
    expect(SLOT_ACCEPTS.LWB).toEqual(['LWB', 'LB', 'LM'])
    expect(SLOT_ACCEPTS.RWB).toEqual(['RWB', 'RB', 'RM'])
  })

  it('every non-wingback slot accepts exactly itself', () => {
    for (const [slot, accepts] of Object.entries(SLOT_ACCEPTS)) {
      if (slot === 'LWB' || slot === 'RWB') continue
      expect(accepts, slot).toEqual([slot])
    }
  })
})

describe('isEligibleForSlot', () => {
  it('a natural LB fills an LWB slot; a natural LW does not', () => {
    expect(isEligibleForSlot(mkPlayer('some-lb', 'LB'), 'LWB')).toBe(true)
    expect(isEligibleForSlot(mkPlayer('some-lw', 'LW'), 'LWB')).toBe(false)
  })

  it('a curated RM alt fills an RWB slot', () => {
    // id verified against data/altPositions.json in Step 1's node command
    expect(isEligibleForSlot(mkPlayer('bayern-2013-14-schweinsteiger', 'CM'), 'RWB')).toBe(true)
  })

  it('wide-mid slots stay strict: natural LW cannot fill LM, natural LM can', () => {
    expect(isEligibleForSlot(mkPlayer('nobody-a', 'LW'), 'LM')).toBe(false)
    expect(isEligibleForSlot(mkPlayer('nobody-b', 'LM'), 'LM')).toBe(true)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/eligibility.test.ts`
Expected: FAIL — `isEligibleForSlot`/`SLOT_ACCEPTS` are not exported (and `'LWB'` is not a valid Position yet).

- [ ] **Step 3: Add LWB/RWB to the `Position` union in `src/types/game.ts`**

Replace the union with:

```typescript
export type Position =
  | 'GK'
  | 'CB' | 'LB' | 'RB'
  | 'LWB' | 'RWB'          // slot-only wingbacks — no player carries these
  | 'CDM' | 'CM' | 'CAM' | 'LM' | 'RM'
  | 'LW' | 'RW' | 'ST'
```

- [ ] **Step 4: Add label/group entries in `src/lib/positionUtils.ts`**

In `POSITION_LABELS`, after the `RB` entry add:

```ts
  LWB: 'Left Wing-Back',
  RWB: 'Right Wing-Back',
```

In `POSITION_GROUPS`, extend the DEF line:

```ts
  CB: 'DEF', LB: 'DEF', RB: 'DEF', LWB: 'DEF', RWB: 'DEF',
```

- [ ] **Step 5: Add the acceptance layer to `src/lib/eligibility.ts`**

Append to the file:

```ts
/**
 * Which player positions a slot accepts. Every slot accepts its own
 * position; wingback slots (back-three formations) also accept the
 * fullback and wide-midfielder of their side. Wingers are deliberately
 * NOT accepted — an LWB is a defender's job.
 */
export const SLOT_ACCEPTS: Record<Position, Position[]> = {
  GK: ['GK'],
  CB: ['CB'],
  LB: ['LB'],
  RB: ['RB'],
  LWB: ['LWB', 'LB', 'LM'],
  RWB: ['RWB', 'RB', 'RM'],
  CDM: ['CDM'],
  CM: ['CM'],
  CAM: ['CAM'],
  LM: ['LM'],
  RM: ['RM'],
  LW: ['LW'],
  RW: ['RW'],
  ST: ['ST'],
}

/** True if any of the player's career positions is accepted by the slot. */
export function isEligibleForSlot(player: Player, slotPosition: Position): boolean {
  const accepted = SLOT_ACCEPTS[slotPosition]
  return getEligiblePositions(player).some((p) => accepted.includes(p))
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx tsc --noEmit && npm test`
Expected: typecheck clean (POSITION_LABELS/GROUPS are `Record<Position, …>`, so the compiler forces the new entries), all suites pass.

- [ ] **Step 7: Commit**

```bash
git add src/types/game.ts src/lib/positionUtils.ts src/lib/eligibility.ts tests/eligibility.test.ts
git commit -m "feat: LWB/RWB slot positions with acceptance-based slot eligibility"
```

---

### Task 2: Wire acceptance into formations, store, and draft/reorder UI

**Files:**
- Modify: `src/data/formations.ts:57-71` (3-4-3) and `:72-87` (3-5-2)
- Modify: `src/store/gameStore.ts:12,112,144-145`
- Modify: `src/components/draft/PlayerList.tsx:5,20`
- Modify: `src/components/draft/DraftScreen.tsx:5,39-47`
- Modify: `src/components/draft/SlotChooser.tsx:5,16`
- Modify: `src/components/reorder/PitchView.tsx:4,18-19`
- Test: `tests/gameStore.test.ts` (append)

**Interfaces:**
- Consumes: `isEligibleForSlot(player, slotPosition)` from `@/lib/eligibility` (Task 1).
- Produces: 3-4-3 slots `lwb`/`rwb` with positions `LWB`/`RWB`; 3-5-2's existing `lwb`/`rwb` slot ids re-typed `LWB`/`RWB`. All slot-eligibility decisions flow through `isEligibleForSlot`.

- [ ] **Step 1: Write the failing tests — append to `tests/gameStore.test.ts`**

The file already has `mkPlayer(id, position, rating = 85)` and `testClub`. Append:

```ts
describe('wingback slots', () => {
  it('3-4-3 and 3-5-2 expose LWB/RWB slots', () => {
    useGameStore.getState().selectFormation('3-4-3')
    let slots = useGameStore.getState().draftSlots
    expect(slots.filter((s) => s.position === 'LWB')).toHaveLength(1)
    expect(slots.filter((s) => s.position === 'RWB')).toHaveLength(1)

    useGameStore.getState().resetGame()
    useGameStore.getState().selectFormation('3-5-2')
    slots = useGameStore.getState().draftSlots
    expect(slots.filter((s) => s.position === 'LWB')).toHaveLength(1)
    expect(slots.filter((s) => s.position === 'RWB')).toHaveLength(1)
  })

  it('drafts a natural LB into the LWB slot', () => {
    useGameStore.getState().selectFormation('3-4-3')
    const lwb = useGameStore.getState().draftSlots.find((s) => s.position === 'LWB')!
    useGameStore.getState().setCurrentSpin({ ...testClub, players: [mkPlayer('t-lb2', 'LB')] })
    useGameStore.getState().draftPlayerToSlot('t-lb2', lwb.slotId)
    const after = useGameStore.getState().draftSlots.find((s) => s.slotId === lwb.slotId)!
    expect(after.player?.id).toBe('t-lb2')
  })

  it('rejects a natural LW from the LWB slot', () => {
    useGameStore.getState().selectFormation('3-4-3')
    const lwb = useGameStore.getState().draftSlots.find((s) => s.position === 'LWB')!
    useGameStore.getState().setCurrentSpin({ ...testClub, players: [mkPlayer('t-lw2', 'LW')] })
    useGameStore.getState().draftPlayerToSlot('t-lw2', lwb.slotId)
    const after = useGameStore.getState().draftSlots.find((s) => s.slotId === lwb.slotId)!
    expect(after.player).toBeNull()
  })

  it('blocks a reorder swap that would put a CB at wingback', () => {
    useGameStore.getState().selectFormation('3-4-3')
    const slots = useGameStore.getState().draftSlots
    const lwb = slots.find((s) => s.position === 'LWB')!
    const cb = slots.find((s) => s.position === 'CB')!

    useGameStore.getState().setCurrentSpin({ ...testClub, players: [mkPlayer('t-lb3', 'LB')] })
    useGameStore.getState().draftPlayerToSlot('t-lb3', lwb.slotId)
    useGameStore.getState().setCurrentSpin({ ...testClub, players: [mkPlayer('t-cb3', 'CB')] })
    useGameStore.getState().draftPlayerToSlot('t-cb3', cb.slotId)

    useGameStore.getState().swapPositions(lwb.slotId, cb.slotId)
    const after = useGameStore.getState().draftSlots
    expect(after.find((s) => s.slotId === lwb.slotId)!.player?.id).toBe('t-lb3')
    expect(after.find((s) => s.slotId === cb.slotId)!.player?.id).toBe('t-cb3')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/gameStore.test.ts`
Expected: FAIL — no LWB/RWB slots exist in the formations yet.

- [ ] **Step 3: Re-type the wide slots in `src/data/formations.ts`**

In the `3-4-3` definition, replace the two wide-mid slots:

```ts
      { id: 'rwb', position: 'RWB', x: 80, y: 50 },
```
(replacing `{ id: 'rm',  position: 'RM',  x: 80, y: 50 },`) and

```ts
      { id: 'lwb', position: 'LWB', x: 20, y: 50 },
```
(replacing `{ id: 'lm',  position: 'LM',  x: 20, y: 50 },`).

In the `3-5-2` definition, the slot ids are already `rwb`/`lwb` — change only their positions:

```ts
      { id: 'rwb', position: 'RWB', x: 82, y: 50 },
      ...
      { id: 'lwb', position: 'LWB', x: 18, y: 50 },
```
(previously `position: 'RB'` / `position: 'LB'`).

- [ ] **Step 4: Switch the store to `isEligibleForSlot`**

In `src/store/gameStore.ts`:
- Line 12 import becomes: `import { isEligibleForSlot } from '@/lib/eligibility'`
- Line 112: `if (!isEligibleForSlot(player, draftSlots[idx].position)) return`
- Lines 144–145:
```ts
    if (a.player && !isEligibleForSlot(a.player, b.position)) return
    if (b.player && !isEligibleForSlot(b.player, a.position)) return
```

- [ ] **Step 5: Switch the draft/reorder UI call sites**

`src/components/draft/PlayerList.tsx` — line 5 import becomes `import { isEligibleForSlot } from '@/lib/eligibility'`; inside the `useMemo`, delete the `const emptySet = new Set(emptyPositions)` line and change the pickability check (line ~20) to:

```ts
        : emptyPositions.some((slotPos) => isEligibleForSlot(player, slotPos))
```

`src/components/draft/DraftScreen.tsx` — line 5 import becomes `import { isEligibleForSlot } from '@/lib/eligibility'`; replace the `isDeadSpin` memo body with:

```ts
  const isDeadSpin = useMemo(() => {
    if (!landedCS) return false
    return !landedCS.players.some(
      (p) =>
        !draftedPlayerNames.has(p.name) &&
        emptyPositions.some((slotPos) => isEligibleForSlot(p, slotPos))
    )
  }, [landedCS, emptyPositions, draftedPlayerNames])
```

`src/components/draft/SlotChooser.tsx` — line 5 import becomes `import { isEligibleForSlot } from '@/lib/eligibility'`; line 16:

```ts
    (s) => s.player === null && isEligibleForSlot(player, s.position)
```

`src/components/reorder/PitchView.tsx` — line 4 import becomes `import { isEligibleForSlot } from '@/lib/eligibility'`; lines 18–19:

```ts
    if (selectedSlot.player && !isEligibleForSlot(selectedSlot.player, target.position)) return false
    if (target.player && !isEligibleForSlot(target.player, selectedSlot.position)) return false
```

- [ ] **Step 6: Gates**

Run: `npx tsc --noEmit && npm test`
Expected: typecheck clean; all suites pass, including Task 1's and this task's new tests. (No remaining `isEligibleFor(` slot-context call sites: `grep -rn "isEligibleFor(" src/` should show only `eligibility.ts` itself.)

- [ ] **Step 7: Commit**

```bash
git add src/data/formations.ts src/store/gameStore.ts src/components/draft src/components/reorder/PitchView.tsx tests/gameStore.test.ts
git commit -m "feat: wingback slots in 3-4-3/3-5-2 with acceptance-based eligibility everywhere"
```

---

### Task 3: Wide-mid curation pass (LM/RM) + coverage tests

**Files:**
- Modify: `data/altPositions.json` (targeted additions only)
- Test: `tests/altPositionsData.test.ts` (append), `tests/playersData.test.ts` (append)

**Interfaces:**
- Consumes: existing validation suites (must keep passing).
- Produces: LM/RM coverage floors met; slot-only guarantee test for players.json.

This is knowledge work in the spirit of the original curation: add `LM` and/or `RM` alt positions ONLY to players with genuine career wide-midfield appearance volume (Transfermarkt-grounded — the era's hard-working wide players: Park Ji-sung, Dirk Kuyt, Antonio Valencia, Ashley Young, Ángel Di María, Florent Malouda, Damien Duff types). Pure wingers (Messi, Ronaldo, Robben, Bale-at-peak) NEVER get the tag. Respect the existing 1–3 alts-per-entry cap — if a player already has 3 alts, adding LM/RM means judging whether it belongs in his top career positions; if not, leave him out. If a coverage floor cannot be met honestly, STOP and report BLOCKED with the honest numbers instead of padding.

- [ ] **Step 1: Write the failing coverage tests — append to `tests/altPositionsData.test.ts`**

The file already defines `clubs` (the parsed ClubSeason[]) and imports `altPositions`. Append:

```ts
describe('wide-mid coverage (LM/RM)', () => {
  const eligibleFor = (p: { id: string; position: string }, pos: string) =>
    p.position === pos ||
    ((altPositions as Record<string, string[]>)[p.id] ?? []).includes(pos)

  it('has at least 90 LM-eligible and 90 RM-eligible players', () => {
    const all = clubs.flatMap((cs) => cs.players)
    expect(all.filter((p) => eligibleFor(p, 'LM')).length).toBeGreaterThanOrEqual(90)
    expect(all.filter((p) => eligibleFor(p, 'RM')).length).toBeGreaterThanOrEqual(90)
  })

  it('leaves at most 6 club-seasons without an LM- or RM-eligible player', () => {
    const lacking = (pos: string) =>
      clubs.filter((cs) => !cs.players.some((p) => eligibleFor(p, pos))).length
    expect(lacking('LM')).toBeLessThanOrEqual(6)
    expect(lacking('RM')).toBeLessThanOrEqual(6)
  })
})
```

- [ ] **Step 2: Append the slot-only guarantee to `tests/playersData.test.ts`**

Inside the existing describe (or a new one):

```ts
  it('no player naturally plays a slot-only position (LWB/RWB)', () => {
    for (const cs of clubs) {
      for (const p of cs.players) {
        expect(['LWB', 'RWB'], p.id).not.toContain(p.position)
      }
    }
  })
```

(Note: `tests/altPositionsData.test.ts`'s `VALID_POSITIONS` list already excludes LWB/RWB — leave it as the 12 player positions; it enforces that altPositions never uses them.)

- [ ] **Step 3: Run tests to verify the coverage tests fail**

Run: `npx vitest run tests/altPositionsData.test.ts tests/playersData.test.ts`
Expected: the two coverage tests FAIL (currently ~60 LM / ~51 RM eligible; 14 / 8 uncovered club-seasons); the slot-only test PASSES (data never had LWB/RWB).

- [ ] **Step 4: Print the candidate worklist**

Run:
```bash
node -e "
const d = require('./data/players.json');
const a = require('./data/altPositions.json');
const elig = (p, pos) => p.position === pos || (a[p.id] ?? []).includes(pos);
for (const cs of d) {
  const lm = cs.players.some((p) => elig(p, 'LM'));
  const rm = cs.players.some((p) => elig(p, 'RM'));
  console.log('== ' + cs.club + ' ' + cs.season + (lm ? '' : '  [NO LM]') + (rm ? '' : '  [NO RM]'));
  for (const p of cs.players)
    if (['LW','RW','LM','RM','CAM','CM','LB','RB'].includes(p.position))
      console.log('  ' + p.id + ' | ' + p.position + ' | alts: ' + JSON.stringify(a[p.id] ?? []) + ' | ' + p.name);
}" > /tmp/wide-worklist.txt
```
Work through the whole list, prioritizing the `[NO LM]`/`[NO RM]` club-seasons.

- [ ] **Step 5: Author the additions and iterate until the coverage tests pass**

Edit `data/altPositions.json` (add `LM`/`RM` into existing arrays or add new entries). Re-run Step 3's command after each batch. All five original validation tests must stay green.

- [ ] **Step 6: Full suite + commit**

Run: `npm test` → all pass.

```bash
git add data/altPositions.json tests/altPositionsData.test.ts tests/playersData.test.ts
git commit -m "data: wide-mid curation pass - LM/RM eligibility with coverage floors"
```

---

### Task 4: End-to-end verification

**Files:** none committed (verification only; commit fixes separately if needed)

- [ ] **Step 1: Full gate**

Run: `npx tsc --noEmit && npm test && npm run build` → all pass.

- [ ] **Step 2: Browser QA — wingbacks**

Dev server (`.claude/launch.json` name `dev`) → new game (Easy) → lock **3-4-3**:
1. The formation card shows `1×LWB 1×RWB` chips.
2. Spin: fullbacks and wide-mids show as pickable when the wingback slots are open; pure wingers (e.g. a Robben/Messi-type with no LM/RM/fullback history) show "No open slot" once only wingback slots remain — spot-check by drafting the other slots first if needed, or simply confirm the SlotChooser for a natural LB lists the LWB slot.
3. Draft an LB into LWB via the slot chooser; the pitch/squad review shows him at `LWB` with the Left Wing-Back label.
4. Reorder screen: selecting the LWB player dims non-fullback/wide-mid swap targets.

- [ ] **Step 3: Browser QA — strict wide-mids**

New game → lock **4-5-1**: confirm the LM/RM slots offer only genuine wide-mid-eligible players (a curated Valencia/Park type is pickable; a pure winger is not).

- [ ] **Step 4: Simulation sanity**

Complete any draft in 3-4-3 and simulate: results screen renders; the wingbacks appear in the XI recap with the LWB/RWB slot tags; team strength DEF bucket includes them (OVR sane).

- [ ] **Step 5: Report** (commit any fixes separately with clear messages)
