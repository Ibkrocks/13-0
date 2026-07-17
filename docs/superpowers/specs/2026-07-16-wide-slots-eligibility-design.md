# Wide Slots: Wingbacks + Wide-Mid Curation — Design

**Date:** 2026-07-16
**Status:** Approved by user

## Problem

The dataset has very few classic wide midfielders: 16 natural LM and 17 natural
RM players (vs 41 LW / 41 RW). Even with curated alt positions, only 60 players
are LM-eligible and 51 RM-eligible — and 14 of 45 club-seasons have **no**
LM-eligible player at all (8 for RM). Three formations use LM/RM slots
(4-2-3-1, 3-4-3, 4-5-1), so drafts frequently dead-spin on those slots.

The two slot kinds mean different things and get different fixes:

1. 3-4-3's wide slots are semantically **wingbacks** — categorically fillable
   by fullbacks, no per-player judgment needed.
2. 4-2-3-1 / 4-5-1 wide-mid slots are about **who the player is** — wingers
   who track back (Park, Kuyt, Valencia) played there; Messi/Ronaldo/Robben
   never did. Realism must stay per-player.

## 1. Wingback slots (3-4-3): new LWB / RWB slot positions

- Add `'LWB' | 'RWB'` to the `Position` union in `src/types/game.ts`.
  These are **slot-only** positions: no player in `data/players.json` carries
  them naturally and `data/altPositions.json` must never use them (test-enforced).
- `POSITION_GROUPS`: LWB → `'DEF'`, RWB → `'DEF'` (user decision — wingbacks
  count as defenders for team strength and goal/assist attribution; existing
  DEF weights apply unchanged).
- `POSITION_LABELS`: LWB → `'Left Wing-Back'`, RWB → `'Right Wing-Back'`.
- `src/data/formations.ts`: 3-4-3's left-wide slot becomes position `LWB`
  (slot id `lwb`), right-wide becomes `RWB` (slot id `rwb`). Pitch x/y
  coordinates unchanged.
- 3-5-2's wide slots (already named `rwb`/`lwb` in the code but typed RB/LB)
  become `RWB`/`LWB` as well — same wingback semantics, same acceptance.
  No other formation changes.

### Slot acceptance map

Eligibility gains a slot-side layer in `src/lib/eligibility.ts`:

```ts
// Which player positions a slot of a given position accepts.
// Every position accepts itself; wingback slots also accept the
// fullback and wide-mid of their side.
export const SLOT_ACCEPTS: Record<Position, Position[]> = {
  // ...every position: [itself], except:
  LWB: ['LWB', 'LB', 'LM'],
  RWB: ['RWB', 'RB', 'RM'],
}

export function isEligibleForSlot(player: Player, slotPosition: Position): boolean {
  const accepted = SLOT_ACCEPTS[slotPosition]
  return getEligiblePositions(player).some((p) => accepted.includes(p))
}
```

- `getEligiblePositions` (player side) is unchanged.
- `isEligibleFor(player, position)` remains for exact position membership;
  every **slot-context** call site switches to `isEligibleForSlot`:
  `draftPlayerToSlot` and `swapPositions` in the store, `PlayerList`
  pickability, `SlotChooser` options, `DraftScreen` dead-spin detection,
  `PitchView.canSwapWith`.
- Wingers (LW/RW) are NOT accepted in wingback slots — no Messi at RWB.

## 2. Wide-mid slots (4-2-3-1, 4-5-1): stay strict + curation pass

- LM/RM slots keep exact-position eligibility (via the acceptance map each
  accepts only itself).
- A targeted curation pass over `data/altPositions.json` adds `LM` / `RM`
  alt positions to players with **genuine career wide-midfield volume**
  (Transfermarkt-grounded, same standard as the original pass: real
  appearance volume, curator discretion; hard-working wide players like
  Park Ji-sung, Dirk Kuyt, Antonio Valencia, Ashley Young, Ángel Di María —
  NOT pure wingers like Messi, Ronaldo, Robben, who never get the tag).
- Honesty outranks coverage: a club-season with genuinely no wide-mid keeps
  none. Target (test-enforced floors, achievable honestly):
  - ≥ 90 LM-eligible and ≥ 90 RM-eligible players dataset-wide
    (currently 60 / 51).
  - ≤ 6 club-seasons without an LM-eligible player and ≤ 6 without an
    RM-eligible player (currently 14 / 8). Dead spins on these slots remain
    possible but rare; the existing free re-spin covers them.
  - If a floor cannot be reached honestly, the curator stops and surfaces it
    (the floor gets adjusted) — padding with invented positions is never the
    answer.
- Existing altPositions validation rules continue to apply (real ids, 1–3
  valid positions, no natural-position duplicates, GK isolation).

## 3. Knock-on effects

- **Team strength** (`calculateTeamStrength`): LWB/RWB slots bucket as DEF via
  `POSITION_GROUPS` — no code change beyond the map entries.
- **Attribution**: wingbacks get DEF scorer/assist weights — no code change.
- **UI**: formation cards, draft progress, slot chooser, pitch view, and XI
  recap all render slot positions generically — they pick up `LWB`/`RWB` and
  the new labels automatically. Verify visually.
- **Formation card chips** for 3-4-3 will show `1×LWB 1×RWB` instead of
  `1×LM 1×RM`.

## 4. Testing

- Acceptance map: LWB accepts LB/LM but not LW/CB; RWB mirrors; every other
  position accepts only itself.
- `isEligibleForSlot`: a natural LB fills LWB; a curated RB→RM player fills
  RWB; a natural LW without LM does NOT fill LWB or LM.
- Store guards: drafting an LB into the 3-4-3 LWB slot succeeds; drafting a
  LW into it is rejected; reorder swap between LWB and LB slots allowed,
  LWB ↔ LW blocked (unless the players' careers allow it).
- Data tests: no LWB/RWB anywhere in players.json or altPositions.json;
  the coverage floors from section 2.
- Existing suites keep passing (strength bucketing, simulation invariants,
  draft store).
- Browser QA: draft through 3-4-3 filling both wingback slots; confirm a
  4-5-1 draft offers only genuine wide-mids for LM/RM.

## Out of scope

- Dataset expansion to more seasons (its own future phase; noted that
  post-2015 squads make LM/RM scarcer, which this design already absorbs).
- Sharing (Phase 6).
- Any other formation reshuffles.
