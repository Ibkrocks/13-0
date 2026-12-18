# Formation Variants — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Grow the formation list from 6 to 12 shapes (4-3-3 Flat/Holding/Attack, 4-2-3-1 Wide/Narrow/Wingers, 4-1-2-1-2 Narrow/Wide, 4-4-2 Flat, plus unchanged 3-4-3 / 3-5-2 / 4-5-1) and rework the picker into seven family cards with in-place variant toggle chips.

**Architecture:** Pure data change plus one component rework. `FormationDefinition` gains `family`/`variant`/`isDefault`; a derived `FORMATION_FAMILIES` grouping feeds the picker. The engine (eligibility, draft, simulation, results) consumes slots generically and is untouched.

**Tech Stack:** Next.js 16 / React 19 / TypeScript / Zustand 5 / framer-motion / Vitest.

**Spec:** `docs/superpowers/specs/2026-07-17-formation-variants-design.md`

## Global Constraints

- Exactly 12 formations; names are the 12-literal `FormationName` union from the spec. Renames: `'4-3-3'` → `'4-3-3 Flat'`, `'4-2-3-1'` → `'4-2-3-1 Wide'`, `'4-1-2-1-2'` → `'4-1-2-1-2 Narrow'`. `'3-4-3'`, `'3-5-2'`, `'4-5-1'` keep bare names (`variant: 'Classic'`).
- Exactly one `isDefault: true` per family; defaults are the classic looks (Flat / Wide / Narrow-diamond / Classic).
- Existing formations' slots (ids, positions, coordinates) are byte-identical to today; only the six new shapes add slots.
- Family card order: 4-3-3, 4-2-3-1, 4-1-2-1-2, 3-4-3, 3-5-2, 4-5-1, 4-4-2 (declaration order drives grouping).
- Engine untouched: no changes under `src/lib/`, `src/store/` (store logic), or `src/components/` outside FormationPicker.
- Visual language: existing dark zinc palette + framer-motion; match surrounding code style.

---

### Task 1: Types, 12-formation data, and data tests

**Files:**
- Modify: `src/types/game.ts` (FormationName union, FormationDefinition fields)
- Modify: `src/data/formations.ts` (full rewrite: 12 definitions + FORMATION_FAMILIES)
- Modify: `tests/gameStore.test.ts` (rename `'4-3-3'` refs; add all-12 selection test)
- Test: `tests/formationsData.test.ts` (new)

**Interfaces:**
- Consumes: `isEligibleForSlot` from `@/lib/eligibility` (tests only).
- Produces (Task 2 depends on these exact names):
  - `FormationDefinition` = `{ name: FormationName; family: string; variant: string; isDefault: boolean; slots: PositionSlot[] }`
  - `FORMATION_FAMILIES: FormationFamily[]` where `FormationFamily = { family: string; variants: FormationDefinition[]; default: FormationDefinition }`, exported from `@/data/formations`
  - `FORMATIONS` and `getFormation(name: string)` unchanged in shape.

- [ ] **Step 1: Update `src/types/game.ts`**

Replace the `FormationName` union with:

```typescript
export type FormationName =
  | '4-3-3 Flat' | '4-3-3 Holding' | '4-3-3 Attack'
  | '4-2-3-1 Wide' | '4-2-3-1 Narrow' | '4-2-3-1 Wingers'
  | '4-1-2-1-2 Narrow' | '4-1-2-1-2 Wide'
  | '4-4-2 Flat'
  | '3-4-3'
  | '3-5-2'
  | '4-5-1'
```

Replace the `FormationDefinition` type with:

```typescript
export type FormationDefinition = {
  name: FormationName        // unique full display name, e.g. '4-2-3-1 Narrow'
  family: string             // e.g. '4-2-3-1'
  variant: string            // e.g. 'Narrow'; single-variant families use 'Classic'
  isDefault: boolean         // exactly one default per family (the classic look)
  slots: PositionSlot[]
}
```

- [ ] **Step 2: Write the failing test `tests/formationsData.test.ts`**

```ts
import { describe, it, expect } from 'vitest'
import { FORMATIONS, FORMATION_FAMILIES, getFormation } from '@/data/formations'
import { isEligibleForSlot } from '@/lib/eligibility'
import type { ClubSeason } from '@/types/game'
import playersData from '../data/players.json'

const allPlayers = (playersData as ClubSeason[]).flatMap((cs) => cs.players)

describe('formations data', () => {
  it('has 12 uniquely named formations', () => {
    expect(FORMATIONS).toHaveLength(12)
    expect(new Set(FORMATIONS.map((f) => f.name)).size).toBe(12)
  })

  it('every formation has 11 slots with unique ids and exactly one GK', () => {
    for (const f of FORMATIONS) {
      expect(f.slots, f.name).toHaveLength(11)
      expect(new Set(f.slots.map((s) => s.id)).size, f.name).toBe(11)
      expect(f.slots.filter((s) => s.position === 'GK'), f.name).toHaveLength(1)
    }
  })

  it('groups into 7 families, each with exactly one default', () => {
    expect(FORMATION_FAMILIES).toHaveLength(7)
    expect(FORMATION_FAMILIES.map((fam) => fam.family)).toEqual([
      '4-3-3', '4-2-3-1', '4-1-2-1-2', '3-4-3', '3-5-2', '4-5-1', '4-4-2',
    ])
    for (const fam of FORMATION_FAMILIES) {
      expect(fam.variants.filter((v) => v.isDefault), fam.family).toHaveLength(1)
      expect(fam.default.isDefault, fam.family).toBe(true)
      for (const v of fam.variants) expect(v.family, v.name).toBe(fam.family)
    }
  })

  it('every slot of every formation is draftable from the dataset', () => {
    for (const f of FORMATIONS) {
      for (const slot of f.slots) {
        const someone = allPlayers.some((p) => isEligibleForSlot(p, slot.position))
        expect(someone, `${f.name} ${slot.id} (${slot.position})`).toBe(true)
      }
    }
  })

  it('renamed formations resolve and old bare names do not', () => {
    expect(getFormation('4-3-3 Flat')?.slots).toHaveLength(11)
    expect(getFormation('4-2-3-1 Wide')?.slots).toHaveLength(11)
    expect(getFormation('4-1-2-1-2 Narrow')?.slots).toHaveLength(11)
    expect(getFormation('4-4-2 Flat')?.slots).toHaveLength(11)
    expect(getFormation('4-3-3')).toBeUndefined()
    expect(getFormation('4-2-3-1')).toBeUndefined()
    expect(getFormation('3-4-3')?.slots).toHaveLength(11) // bare name kept
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run tests/formationsData.test.ts`
Expected: FAIL — `FORMATION_FAMILIES` is not exported (and only 6 formations exist).

- [ ] **Step 4: Rewrite `src/data/formations.ts`**

Full new content (existing six formations' slots are copied verbatim from the current file — only metadata fields are added; the six new shapes use the spec's coordinates):

```ts
import type { FormationDefinition } from '@/types/game'

// x = % from left (0=left touchline, 100=right touchline, 50=centre)
// y = % from top (0=attacking end, 100=own goal)
// Goalkeeper sits at y=88, strikers at y=12
// Declaration order drives family order in the picker.

export const FORMATIONS: FormationDefinition[] = [
  // ── 4-3-3 family ──────────────────────────────────────────────────────────
  {
    name: '4-3-3 Flat', family: '4-3-3', variant: 'Flat', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cm1', position: 'CM',  x: 70, y: 50 },
      { id: 'cm2', position: 'CM',  x: 50, y: 48 },
      { id: 'cm3', position: 'CM',  x: 30, y: 50 },
      { id: 'rw',  position: 'RW',  x: 80, y: 25 },
      { id: 'st',  position: 'ST',  x: 50, y: 18 },
      { id: 'lw',  position: 'LW',  x: 20, y: 25 },
    ],
  },
  {
    name: '4-3-3 Holding', family: '4-3-3', variant: 'Holding', isDefault: false,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cdm', position: 'CDM', x: 50, y: 58 },
      { id: 'cm1', position: 'CM',  x: 66, y: 46 },
      { id: 'cm2', position: 'CM',  x: 34, y: 46 },
      { id: 'rw',  position: 'RW',  x: 80, y: 25 },
      { id: 'st',  position: 'ST',  x: 50, y: 18 },
      { id: 'lw',  position: 'LW',  x: 20, y: 25 },
    ],
  },
  {
    name: '4-3-3 Attack', family: '4-3-3', variant: 'Attack', isDefault: false,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cm1', position: 'CM',  x: 66, y: 52 },
      { id: 'cm2', position: 'CM',  x: 34, y: 52 },
      { id: 'cam', position: 'CAM', x: 50, y: 36 },
      { id: 'rw',  position: 'RW',  x: 80, y: 25 },
      { id: 'st',  position: 'ST',  x: 50, y: 18 },
      { id: 'lw',  position: 'LW',  x: 20, y: 25 },
    ],
  },

  // ── 4-2-3-1 family ────────────────────────────────────────────────────────
  {
    name: '4-2-3-1 Wide', family: '4-2-3-1', variant: 'Wide', isDefault: true,
    slots: [
      { id: 'gk',   position: 'GK',  x: 50, y: 88 },
      { id: 'rb',   position: 'RB',  x: 78, y: 70 },
      { id: 'cb1',  position: 'CB',  x: 60, y: 72 },
      { id: 'cb2',  position: 'CB',  x: 40, y: 72 },
      { id: 'lb',   position: 'LB',  x: 22, y: 70 },
      { id: 'cdm1', position: 'CDM', x: 60, y: 55 },
      { id: 'cdm2', position: 'CDM', x: 40, y: 55 },
      { id: 'rm',   position: 'RM',  x: 78, y: 35 },
      { id: 'cam',  position: 'CAM', x: 50, y: 33 },
      { id: 'lm',   position: 'LM',  x: 22, y: 35 },
      { id: 'st',   position: 'ST',  x: 50, y: 16 },
    ],
  },
  {
    name: '4-2-3-1 Narrow', family: '4-2-3-1', variant: 'Narrow', isDefault: false,
    slots: [
      { id: 'gk',   position: 'GK',  x: 50, y: 88 },
      { id: 'rb',   position: 'RB',  x: 78, y: 70 },
      { id: 'cb1',  position: 'CB',  x: 60, y: 72 },
      { id: 'cb2',  position: 'CB',  x: 40, y: 72 },
      { id: 'lb',   position: 'LB',  x: 22, y: 70 },
      { id: 'cdm1', position: 'CDM', x: 60, y: 55 },
      { id: 'cdm2', position: 'CDM', x: 40, y: 55 },
      { id: 'cam1', position: 'CAM', x: 68, y: 33 },
      { id: 'cam2', position: 'CAM', x: 50, y: 31 },
      { id: 'cam3', position: 'CAM', x: 32, y: 33 },
      { id: 'st',   position: 'ST',  x: 50, y: 14 },
    ],
  },
  {
    name: '4-2-3-1 Wingers', family: '4-2-3-1', variant: 'Wingers', isDefault: false,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cm1', position: 'CM',  x: 60, y: 52 },
      { id: 'cm2', position: 'CM',  x: 40, y: 52 },
      { id: 'rw',  position: 'RW',  x: 80, y: 30 },
      { id: 'cam', position: 'CAM', x: 50, y: 33 },
      { id: 'lw',  position: 'LW',  x: 20, y: 30 },
      { id: 'st',  position: 'ST',  x: 50, y: 14 },
    ],
  },

  // ── 4-1-2-1-2 family ──────────────────────────────────────────────────────
  {
    name: '4-1-2-1-2 Narrow', family: '4-1-2-1-2', variant: 'Narrow', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cdm', position: 'CDM', x: 50, y: 56 },
      { id: 'cm1', position: 'CM',  x: 68, y: 44 },
      { id: 'cm2', position: 'CM',  x: 32, y: 44 },
      { id: 'cam', position: 'CAM', x: 50, y: 33 },
      { id: 'st1', position: 'ST',  x: 62, y: 16 },
      { id: 'st2', position: 'ST',  x: 38, y: 16 },
    ],
  },
  {
    name: '4-1-2-1-2 Wide', family: '4-1-2-1-2', variant: 'Wide', isDefault: false,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cdm', position: 'CDM', x: 50, y: 56 },
      { id: 'rm',  position: 'RM',  x: 80, y: 46 },
      { id: 'lm',  position: 'LM',  x: 20, y: 46 },
      { id: 'cam', position: 'CAM', x: 50, y: 33 },
      { id: 'st1', position: 'ST',  x: 62, y: 16 },
      { id: 'st2', position: 'ST',  x: 38, y: 16 },
    ],
  },

  // ── 3-4-3 (single variant) ────────────────────────────────────────────────
  {
    name: '3-4-3', family: '3-4-3', variant: 'Classic', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'cb1', position: 'CB',  x: 65, y: 72 },
      { id: 'cb2', position: 'CB',  x: 50, y: 74 },
      { id: 'cb3', position: 'CB',  x: 35, y: 72 },
      { id: 'rwb', position: 'RWB', x: 80, y: 50 },
      { id: 'cm1', position: 'CM',  x: 60, y: 50 },
      { id: 'cm2', position: 'CM',  x: 40, y: 50 },
      { id: 'lwb', position: 'LWB', x: 20, y: 50 },
      { id: 'rw',  position: 'RW',  x: 76, y: 22 },
      { id: 'st',  position: 'ST',  x: 50, y: 16 },
      { id: 'lw',  position: 'LW',  x: 24, y: 22 },
    ],
  },

  // ── 3-5-2 (single variant) ────────────────────────────────────────────────
  {
    name: '3-5-2', family: '3-5-2', variant: 'Classic', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'cb1', position: 'CB',  x: 65, y: 72 },
      { id: 'cb2', position: 'CB',  x: 50, y: 74 },
      { id: 'cb3', position: 'CB',  x: 35, y: 72 },
      { id: 'rwb', position: 'RWB', x: 82, y: 50 },
      { id: 'cm1', position: 'CM',  x: 65, y: 50 },
      { id: 'cm2', position: 'CM',  x: 50, y: 50 },
      { id: 'cm3', position: 'CM',  x: 35, y: 50 },
      { id: 'lwb', position: 'LWB', x: 18, y: 50 },
      { id: 'st1', position: 'ST',  x: 62, y: 18 },
      { id: 'st2', position: 'ST',  x: 38, y: 18 },
    ],
  },

  // ── 4-5-1 (single variant) ────────────────────────────────────────────────
  {
    name: '4-5-1', family: '4-5-1', variant: 'Classic', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'rm',  position: 'RM',  x: 82, y: 47 },
      { id: 'cm1', position: 'CM',  x: 65, y: 48 },
      { id: 'cm2', position: 'CM',  x: 50, y: 48 },
      { id: 'cm3', position: 'CM',  x: 35, y: 48 },
      { id: 'lm',  position: 'LM',  x: 18, y: 47 },
      { id: 'st',  position: 'ST',  x: 50, y: 16 },
    ],
  },

  // ── 4-4-2 family ──────────────────────────────────────────────────────────
  {
    name: '4-4-2 Flat', family: '4-4-2', variant: 'Flat', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'rm',  position: 'RM',  x: 80, y: 46 },
      { id: 'cm1', position: 'CM',  x: 60, y: 48 },
      { id: 'cm2', position: 'CM',  x: 40, y: 48 },
      { id: 'lm',  position: 'LM',  x: 20, y: 46 },
      { id: 'st1', position: 'ST',  x: 62, y: 18 },
      { id: 'st2', position: 'ST',  x: 38, y: 18 },
    ],
  },
]

export const getFormation = (name: string): FormationDefinition | undefined =>
  FORMATIONS.find((f) => f.name === name)

// ── Family grouping (derived; declaration order preserved) ──────────────────

export type FormationFamily = {
  family: string
  variants: FormationDefinition[]
  default: FormationDefinition
}

export const FORMATION_FAMILIES: FormationFamily[] = (() => {
  const order: string[] = []
  const byFamily = new Map<string, FormationDefinition[]>()
  for (const f of FORMATIONS) {
    if (!byFamily.has(f.family)) {
      byFamily.set(f.family, [])
      order.push(f.family)
    }
    byFamily.get(f.family)!.push(f)
  }
  return order.map((family) => {
    const variants = byFamily.get(family)!
    return { family, variants, default: variants.find((v) => v.isDefault) ?? variants[0] }
  })
})()
```

- [ ] **Step 5: Update `tests/gameStore.test.ts`**

Replace every occurrence of `selectFormation('4-3-3')` with `selectFormation('4-3-3 Flat')` (there are ~10; `'3-4-3'` and `'3-5-2'` occurrences stay). Then append:

```ts
describe('formation variants', () => {
  it('selectFormation builds 11 draft slots for every formation', () => {
    for (const f of FORMATIONS) {
      useGameStore.getState().resetGame()
      useGameStore.getState().selectFormation(f.name)
      expect(useGameStore.getState().draftSlots, f.name).toHaveLength(11)
      expect(useGameStore.getState().phase, f.name).toBe('drafting')
    }
  })
})
```

and add to the imports at the top: `import { FORMATIONS } from '@/data/formations'`

- [ ] **Step 6: Gates**

Run: `npx tsc --noEmit && npm test`
Expected: typecheck clean (FormationPicker still compiles — it only maps over `FORMATIONS` and uses `formation.name`); all suites pass including the new data test.

- [ ] **Step 7: Commit**

```bash
git add src/types/game.ts src/data/formations.ts tests/formationsData.test.ts tests/gameStore.test.ts
git commit -m "feat: 12 formations with family/variant metadata"
```

---

### Task 2: Picker rework — family cards with variant toggles

> **Superseded** by `2026-11-17-fut-ui-redesign.md` Task 10 (squad-preview landing page).

**Files:**
- Modify: `src/components/formation/FormationPicker.tsx` (full rewrite)

**Interfaces:**
- Consumes: `FORMATION_FAMILIES`, `FormationFamily` from `@/data/formations` (Task 1); store `selectFormation(name)`, `difficulty`, `setDifficulty` (unchanged).
- Produces: the user-facing picker. No new exports.

- [ ] **Step 1: Rewrite `src/components/formation/FormationPicker.tsx`**

Full new content (MiniPitch, difficulty selector, CTA styling, and animation stagger are carried over from the current file; FormationCard becomes FamilyCard with variant chips; the unused `hoveredFormation` state from the old file is dropped):

```tsx
'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FORMATION_FAMILIES, type FormationFamily } from '@/data/formations'
import { useGameStore } from '@/store/gameStore'
import type { FormationDefinition, FormationName } from '@/types/game'

// ─── Mini Pitch SVG ─────────────────────────────────────────────────────────

function MiniPitch({ formation, isSelected }: { formation: FormationDefinition; isSelected: boolean }) {
  const dotColor = isSelected ? '#ffffff' : '#a1a1aa'
  const dotGlow = isSelected ? 'rgba(255,255,255,0.5)' : 'transparent'

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      {/* Pitch outline */}
      <rect x="2" y="2" width="96" height="96" rx="2" fill="none" stroke="#3f3f46" strokeWidth="0.8" />

      {/* Centre line */}
      <line x1="2" y1="50" x2="98" y2="50" stroke="#3f3f46" strokeWidth="0.5" />

      {/* Centre circle */}
      <circle cx="50" cy="50" r="12" fill="none" stroke="#3f3f46" strokeWidth="0.5" />
      <circle cx="50" cy="50" r="1" fill="#3f3f46" />

      {/* Penalty areas */}
      <rect x="25" y="2" width="50" height="14" fill="none" stroke="#3f3f46" strokeWidth="0.4" />
      <rect x="25" y="84" width="50" height="14" fill="none" stroke="#3f3f46" strokeWidth="0.4" />

      {/* Goal areas */}
      <rect x="35" y="2" width="30" height="6" fill="none" stroke="#3f3f46" strokeWidth="0.3" />
      <rect x="35" y="92" width="30" height="6" fill="none" stroke="#3f3f46" strokeWidth="0.3" />

      {/* Player dots */}
      {formation.slots.map((slot) => (
        <g key={slot.id}>
          <circle cx={slot.x} cy={slot.y} r="3.5" fill={dotGlow} className="transition-all duration-300" />
          <circle cx={slot.x} cy={slot.y} r="2.2" fill={dotColor} className="transition-all duration-300" />
        </g>
      ))}
    </svg>
  )
}

// ─── Family Card ────────────────────────────────────────────────────────────

function FamilyCard({
  fam,
  shown,
  isSelected,
  onSelect,
  onShowVariant,
}: {
  fam: FormationFamily
  shown: FormationDefinition       // the variant currently previewed on this card
  isSelected: boolean              // true when the locked-in selection is in this family
  onSelect: () => void
  onShowVariant: (name: FormationName) => void
}) {
  const positionCounts: Record<string, number> = {}
  shown.slots.forEach((s) => {
    positionCounts[s.position] = (positionCounts[s.position] || 0) + 1
  })

  return (
    <motion.button
      onClick={onSelect}
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={`
        relative group cursor-pointer rounded-2xl p-5
        border transition-all duration-300 ease-out
        flex flex-col items-center gap-3
        ${isSelected
          ? 'border-white/80 bg-white/[0.06] shadow-[0_0_30px_rgba(255,255,255,0.08)]'
          : 'border-zinc-700/60 bg-zinc-900/50 hover:border-zinc-400/60 hover:bg-zinc-900/80'
        }
      `}
    >
      {/* Selected indicator */}
      <AnimatePresence>
        {isSelected && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="absolute top-3 right-3 w-5 h-5 rounded-full bg-white flex items-center justify-center"
          >
            <svg viewBox="0 0 16 16" className="w-3 h-3 text-zinc-950" fill="currentColor">
              <path d="M13.78 4.22a.75.75 0 010 1.06l-7.25 7.25a.75.75 0 01-1.06 0L2.22 9.28a.75.75 0 011.06-1.06L6 10.94l6.72-6.72a.75.75 0 011.06 0z" />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Family name */}
      <h3 className={`
        text-2xl font-bold tracking-tight transition-colors duration-300
        ${isSelected ? 'text-white' : 'text-zinc-300 group-hover:text-white'}
      `}>
        {fam.family}
      </h3>

      {/* Variant toggle chips (multi-variant families only) */}
      {fam.variants.length > 1 && (
        <div className="flex gap-1 flex-wrap justify-center">
          {fam.variants.map((v) => (
            <span
              key={v.name}
              role="button"
              onClick={(e) => {
                e.stopPropagation()
                onShowVariant(v.name)
              }}
              className={`
                text-[10px] font-semibold px-2 py-0.5 rounded-full cursor-pointer
                transition-colors duration-200
                ${shown.name === v.name
                  ? 'bg-white text-zinc-950'
                  : 'bg-zinc-800 text-zinc-400 hover:text-white'
                }
              `}
            >
              {v.variant}
            </span>
          ))}
        </div>
      )}

      {/* Mini pitch */}
      <div className="w-28 h-28 sm:w-32 sm:h-32">
        <MiniPitch formation={shown} isSelected={isSelected} />
      </div>

      {/* Position breakdown */}
      <div className="flex gap-1.5 flex-wrap justify-center">
        {Object.entries(positionCounts).map(([pos, count]) => (
          <span
            key={pos}
            className={`
              text-[10px] font-medium px-1.5 py-0.5 rounded-md tracking-wide
              ${isSelected
                ? 'bg-white/10 text-zinc-300'
                : 'bg-zinc-800 text-zinc-500 group-hover:text-zinc-400'
              }
            `}
          >
            {count}×{pos}
          </span>
        ))}
      </div>
    </motion.button>
  )
}

// ─── Formation Picker ───────────────────────────────────────────────────────

const DIFFICULTIES = [
  { id: 'easy',   label: 'Easy',   hint: '∞ re-spins' },
  { id: 'normal', label: 'Normal', hint: '3 re-spins' },
  { id: 'hard',   label: 'Hard',   hint: 'No re-spins' },
] as const

export default function FormationPicker() {
  // family → variant name currently previewed on that family's card
  const [shownVariants, setShownVariants] = useState<Record<string, FormationName>>({})
  const [selected, setSelected] = useState<FormationName | null>(null)
  const selectFormation = useGameStore((s) => s.selectFormation)
  const difficulty = useGameStore((s) => s.difficulty)
  const setDifficulty = useGameStore((s) => s.setDifficulty)

  const shownFor = (fam: FormationFamily): FormationDefinition => {
    const name = shownVariants[fam.family]
    return fam.variants.find((v) => v.name === name) ?? fam.default
  }

  const handleShowVariant = (fam: FormationFamily, name: FormationName) => {
    setShownVariants((prev) => ({ ...prev, [fam.family]: name }))
    // If this family is already the selection, follow the toggled variant
    if (selected && fam.variants.some((v) => v.name === selected)) {
      setSelected(name)
    }
  }

  const handleConfirm = () => {
    if (!selected) return
    selectFormation(selected)
  }

  return (
    <main className="min-h-screen flex flex-col items-center px-4 py-12 sm:py-16">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="text-center mb-10 sm:mb-14"
      >
        <h1 className="text-6xl sm:text-7xl md:text-8xl font-black tracking-tighter text-white mb-3">
          13
          <span className="inline-block mx-1 text-zinc-600">–</span>
          0
        </h1>

        <p className="text-zinc-500 text-base sm:text-lg font-medium tracking-wide">
          Build your dream XI. Go unbeaten.
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <div className="h-px w-12 bg-gradient-to-r from-transparent to-zinc-700" />
          <span className="text-xs text-zinc-600 uppercase tracking-[0.2em] font-semibold">
            Choose Formation
          </span>
          <div className="h-px w-12 bg-gradient-to-l from-transparent to-zinc-700" />
        </div>
      </motion.div>

      {/* Family Grid */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 max-w-2xl w-full"
      >
        {FORMATION_FAMILIES.map((fam, index) => {
          const shown = shownFor(fam)
          return (
            <motion.div
              key={fam.family}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 * index, ease: 'easeOut' }}
            >
              <FamilyCard
                fam={fam}
                shown={shown}
                isSelected={selected !== null && fam.variants.some((v) => v.name === selected)}
                onSelect={() => setSelected(shown.name)}
                onShowVariant={(name) => handleShowVariant(fam, name)}
              />
            </motion.div>
          )
        })}
      </motion.div>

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
              <span className="block text-[10px] font-normal text-zinc-600">
                {d.hint}
              </span>
            </button>
          ))}
        </div>
      </motion.div>

      {/* CTA Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.7 }}
        className="mt-10 sm:mt-14"
      >
        <motion.button
          onClick={handleConfirm}
          disabled={!selected}
          whileHover={selected ? { scale: 1.04 } : {}}
          whileTap={selected ? { scale: 0.97 } : {}}
          className={`
            relative px-10 py-3.5 rounded-xl text-base font-semibold tracking-wide
            transition-all duration-300 ease-out overflow-hidden
            ${selected
              ? 'bg-white text-zinc-950 shadow-[0_0_40px_rgba(255,255,255,0.15)] hover:shadow-[0_0_50px_rgba(255,255,255,0.25)] cursor-pointer'
              : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
            }
          `}
        >
          {selected && (
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              transition={{
                repeat: Infinity,
                duration: 2.5,
                ease: 'easeInOut',
                repeatDelay: 1,
              }}
            />
          )}
          <span className="relative z-10">
            {selected ? `Lock in ${selected}` : 'Pick a Formation'}
          </span>
        </motion.button>
      </motion.div>

      {/* Footer accent */}
      <div className="fixed bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-zinc-800 to-transparent" />
    </main>
  )
}
```

Implementation note: the variant chips are `<span role="button">`, not `<button>`, because they live inside the card's `<motion.button>` — nested `<button>` elements are invalid HTML and React would warn. `e.stopPropagation()` keeps a chip tap from also selecting the card.

- [ ] **Step 2: Gates**

Run: `npx tsc --noEmit && npm test`
Expected: both clean (no component tests exist; suites unaffected).

- [ ] **Step 3: Visual check**

Dev server (`.claude/launch.json` name `dev`) → home page:
1. Seven family cards; 4-3-3 and 4-2-3-1 and 4-1-2-1-2 show variant chips; 3-4-3 / 3-5-2 / 4-5-1 / 4-4-2 show none.
2. Tapping a chip swaps the mini-pitch dots and position chips in place without selecting the card.
3. Tapping the card selects it; CTA shows `Lock in <full name>`; toggling a chip on the selected family updates the CTA text.
4. Lock in `4-1-2-1-2 Wide` → draft screen tracker shows RM/LM slots.

- [ ] **Step 4: Commit**

```bash
git add src/components/formation/FormationPicker.tsx
git commit -m "feat: family cards with variant toggles in formation picker"
```

---

### Task 3: End-to-end verification

**Files:** none committed (verification only; commit fixes separately)

- [ ] **Step 1: Full gate**

Run: `npx tsc --noEmit && npm test && npm run build` → all pass.

- [ ] **Step 2: Browser QA**

1. Picker: all checks from Task 2 Step 3 if not already done there.
2. Draft a `4-4-2 Flat` (Easy): the RM/LM slots offer only wide-mid-eligible players (curated Valencia/Park types pickable; pure wingers "No open slot" when only wide-mid slots remain).
3. Draft any variant to completion → simulate → results render with the full variant name in the XI recap header (e.g. `Your XI · 4-2-3-1 Narrow`).
4. Play Again returns to the picker with defaults restored (family cards show default variants).

- [ ] **Step 3: Report**

Note verified checks and any deviations. (If the Browser pane's renderer is stalled — screenshots timing out, `document.hidden === true` — verify the data-level equivalents via a temp node script as done in prior phases, report the visual checks as blocked, and say so plainly.)
