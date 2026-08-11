# Formation Variants — Design

**Date:** 2026-07-17
**Status:** Approved by user

## Problem

The game offers six fixed formations. Real teams play variants of the same
shape (narrow vs wide 4-2-3-1, holding vs attacking 4-3-3), and variants also
give players ways to lean into deep position pools. This phase adds six new
shapes — five variants of existing families plus the new 4-4-2 family — and
reworks the picker to scale.

## 1. Data model (`src/types/game.ts`, `src/data/formations.ts`)

`FormationDefinition` gains:

```ts
export type FormationDefinition = {
  name: FormationName        // unique full display name, e.g. '4-2-3-1 Narrow'
  family: string             // e.g. '4-2-3-1'
  variant: string            // e.g. 'Narrow'; single-variant families use 'Classic'
  isDefault: boolean         // exactly one default per family (the classic look)
  slots: PositionSlot[]
}
```

`FormationName` becomes the 12-literal union:

```ts
export type FormationName =
  | '4-3-3 Flat' | '4-3-3 Holding' | '4-3-3 Attack'
  | '4-2-3-1 Wide' | '4-2-3-1 Narrow' | '4-2-3-1 Wingers'
  | '4-1-2-1-2 Narrow' | '4-1-2-1-2 Wide'
  | '4-4-2 Flat'
  | '3-4-3'
  | '3-5-2'
  | '4-5-1'
```

Renames of existing shapes: `'4-3-3'` → `'4-3-3 Flat'`, `'4-2-3-1'` →
`'4-2-3-1 Wide'`, `'4-1-2-1-2'` → `'4-1-2-1-2 Narrow'`. Their slots are
unchanged. `3-4-3`, `3-5-2`, `4-5-1` keep their bare names (`variant:
'Classic'`, `isDefault: true`). Zustand state is in-memory only — no
persisted old names exist, so renames are safe.

`getFormation(name)` is unchanged. New helper `FORMATION_FAMILIES` (derived,
not hand-maintained): groups `FORMATIONS` by `family` in declaration order.

## 2. New shape layouts

Coordinate conventions follow the existing file (x: 0 left – 100 right;
y: 0 attack – 100 own goal; GK y=88, back line y≈70-72, strikers y≈16-18).
Back four + GK identical to the existing 4-2-3-1 rows unless noted.

**4-3-3 Holding** (family 4-3-3): gk/rb/cb1/cb2/lb as 4-3-3 Flat;
`cdm` (CDM, 50, 58), `cm1` (CM, 66, 46), `cm2` (CM, 34, 46);
`rw` (RW, 80, 25), `st` (ST, 50, 18), `lw` (LW, 20, 25).

**4-3-3 Attack** (family 4-3-3): back five as above;
`cm1` (CM, 66, 52), `cm2` (CM, 34, 52), `cam` (CAM, 50, 36);
front three as above.

**4-2-3-1 Narrow** (family 4-2-3-1): back five as 4-2-3-1 Wide;
`cdm1` (CDM, 60, 55), `cdm2` (CDM, 40, 55);
`cam1` (CAM, 68, 33), `cam2` (CAM, 50, 31), `cam3` (CAM, 32, 33);
`st` (ST, 50, 14).

**4-2-3-1 Wingers** (family 4-2-3-1): back five as Wide;
`cm1` (CM, 60, 52), `cm2` (CM, 40, 52);
`rw` (RW, 80, 30), `cam` (CAM, 50, 33), `lw` (LW, 20, 30);
`st` (ST, 50, 14).

**4-1-2-1-2 Wide** (family 4-1-2-1-2): back five as Narrow;
`cdm` (CDM, 50, 56); `rm` (RM, 80, 46), `lm` (LM, 20, 46);
`cam` (CAM, 50, 33); `st1` (ST, 62, 16), `st2` (ST, 38, 16).

**4-4-2 Flat** (new family 4-4-2): gk (50,88), `rb` (RB, 78, 70),
`cb1` (CB, 60, 72), `cb2` (CB, 40, 72), `lb` (LB, 22, 70);
`rm` (RM, 80, 46), `cm1` (CM, 60, 48), `cm2` (CM, 40, 48), `lm` (LM, 20, 46);
`st1` (ST, 62, 18), `st2` (ST, 38, 18).

## 3. Picker (`src/components/formation/FormationPicker.tsx`)

- Seven family cards in the existing grid (order: 4-3-3, 4-2-3-1, 4-1-2-1-2,
  3-4-3, 3-5-2, 4-5-1, 4-4-2).
- Each card tracks its own selected variant (default = the family's
  `isDefault` shape). Families with >1 variant render small toggle chips
  under the title (e.g. `Flat · Holding · Attack`); tapping a chip swaps the
  card's mini-pitch and position-count chips in place without selecting.
- Tapping the card selects that family+variant; the CTA reads
  `Lock in 4-2-3-1 Narrow` (the full `name`).
- Single-variant families render exactly as today (no chips).
- Existing visual language (zinc palette, motion) unchanged.

## 4. Knock-ons

- Engine untouched: eligibility, drafting, swap guards, team strength,
  attribution, simulation, and results all consume slots generically.
- Position pools after the wide-slots phase support every new slot:
  CAM 144 eligible, CM 203, LW 132, RW 96, LM 92, RM 93, ST 160, CDM 141.
  No new curation; no new dead-spin risk beyond existing levels.
- `XIRecap` / summary show the full variant name via `selectedFormation.name`.

## 5. Testing

New `tests/formationsData.test.ts`:
- 12 definitions; all `name`s unique; every shape has exactly 11 slots with
  unique slot ids and exactly 1 GK slot.
- Exactly one `isDefault` per family; every `family` non-empty.
- Every slot position is draftable: for each formation slot there is ≥1
  player in `data/players.json` eligible via `isEligibleForSlot`.
- Renamed formations resolve: `getFormation('4-3-3 Flat')` etc. return
  11-slot definitions; old bare names (`'4-3-3'`) return undefined.

Store test additions: `selectFormation` on each of the 12 names builds 11
draft slots. Existing tests that reference `'4-3-3'` update to
`'4-3-3 Flat'`; `'3-4-3'` and `'3-5-2'` references are unaffected (bare
names kept).

Browser QA: family card toggles swap pitch + chips; lock-in flows into the
draft with the right slots; a 4-4-2 and a 4-1-2-1-2 Wide draft reach the
wide-mid strictness correctly.

## Out of scope

- Remembering a player's favorite variant across games.
- More families (5-3-2, 4-1-4-1, …) — future data-only additions.
- Sharing (Phase 6).
