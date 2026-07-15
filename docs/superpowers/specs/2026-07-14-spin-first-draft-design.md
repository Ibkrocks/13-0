# Spin-First Draft with Career-Based Position Eligibility — Design

**Date:** 2026-07-14
**Status:** Approved by user

## Problem

The current draft flow picks a target position first, then spins a club, and lets the
user pick **any** player from that club into that position — including absurd picks
like a 94-rated Messi at CB. Two changes were requested:

1. Position eligibility must be enforced: a player can only be drafted into a
   position he actually played in his career.
2. The flow inverts: **spin the club first**, then pick any eligible player for any
   empty slot in the formation.

## 1. Data: per-player career positions

Source of truth is a curated list per player, in the spirit of Transfermarkt career
data: a player is eligible for his **top 2–3 career positions by real appearance
volume** (as a guideline, ~50+ career appearances at a position — a handful of
cameos does not count; curator discretion applies). Career-wide, not limited to
the 5-season dataset window.

Examples (from the user):

- Cristiano Ronaldo → LW, RW, ST (200+ RW, 400+ LW, 300+ ST)
- Philipp Lahm → RB, LB (both in volume; his one-off winger apps do not count)
- Bastian Schweinsteiger → CM, CDM, RM, LM (50+ apps at each)
- Thomas Müller → CAM (SS mapped to CAM), RW
- Andrés Iniesta → CM, LW, CAM

Position-name mapping for curation: SS → CAM, CF → ST, DM → CDM, AM → CAM,
LWB → LB, RWB → RB.

Implementation:

- New file `data/altPositions.json`: `Record<playerId, Position[]>` listing
  **additional** eligible positions beyond the player's natural `position` field.
  Players absent from the file are eligible for their natural position only —
  no invented flexibility.
- Curated by a full pass over all 762 players in `data/players.json`, prioritizing
  accuracy for the recognizable names; ambiguous cases default to natural position
  only. Disputed cases may be spot-checked against Transfermarkt.
- No generic adjacency table. Eligibility comes only from the curated data.
- `Player` type gains nothing; eligibility is resolved via a helper:
  `getEligiblePositions(player): Position[]` in `src/lib/positionUtils.ts`
  (natural position + altPositions lookup).
- The existing data pipeline in `scripts/` is untouched; the overlay is merged at
  load time.

## 2. Draft flow (spin first, then place)

1. User taps **Spin** → slot machine lands on a club-season. No target position.
2. The full squad is listed. A player is **pickable** iff at least one *empty*
   formation slot's position is in his eligible positions and he isn't already
   drafted. Ineligible and already-drafted players stay visible with full info
   (name, rating, position) but greyed out and unclickable.
3. Tapping a pickable player opens a **slot chooser** listing every empty slot he
   can fill. The user always chooses the slot explicitly, even when only one
   option exists.
4. Confirming the slot locks the player in, resets the machine, and the loop
   repeats until all 11 slots are filled → phase advances to `reordering`.

Progress header shows `drafted / 11` (count of filled slots, since there is no
longer a "current slot").

## 3. Difficulty and re-spins

Chosen on the formation screen (segmented control) before locking in the formation:

| Difficulty | Re-spins |
|-----------|----------|
| Easy      | Unlimited |
| Normal    | 3 total   |
| Hard      | None      |

- A **Re-spin** button next to the machine shows the remaining budget (∞ on Easy).
- **Dead spin** — the landed club has zero pickable players for the current empty
  slots — always grants a free forced re-spin on any difficulty, without touching
  the budget. The UI states why.

## 4. Store changes (`src/store/gameStore.ts`)

- Remove `currentSlotIndex` and `draftPlayer(playerId)`.
- Add:
  - `difficulty: 'easy' | 'normal' | 'hard'` (default `'normal'`) +
    `setDifficulty`
  - `respinsLeft: number` (∞ modeled as `Infinity` on Easy) + `useRespin()`
  - `draftPlayerToSlot(playerId: string, slotId: string)` — validates eligibility
    and emptiness, fills the slot from `currentSpin`, clears `currentSpin`,
    advances phase to `reordering` when all 11 are filled.
- `resetGame` resets the new fields.

## 5. UI components

- **FormationPicker** — gains the difficulty selector.
- **DraftScreen** — reworked to the new flow; owns the landed club state, the
  selected-player state, and dead-spin detection.
- **PlayerList / PlayerCard** — show the whole squad; `pickable` is computed from
  eligible positions × empty slots; ineligible cards are greyed with a small
  "can't fill any open slot" affordance.
- **SlotChooser** (new) — appears after picking a player; lists his eligible empty
  slots as buttons (position label + slot); cancellable.
- **DraftProgress** — unchanged visually, but no "current slot" highlight; empty
  vs filled only.

## 6. Knock-on effects

- **Team strength** (`src/lib/simulation.ts`): `calculateTeamStrength` currently
  buckets players by their natural position. Since eligibility can cross groups
  (Iniesta CM → LW slot), it must bucket by the **slot position** the player
  occupies, not his natural position. `calculateTeamStrength(draftSlots)` uses
  `slot.position` for grouping.
- **Reorder phase**: swaps are restricted by the same eligibility rules — a swap
  is allowed only if *both* players are eligible for each other's slots.
  Ineligible swap targets are disabled in the UI.

## 7. Edge cases

- Same club-season landing twice: already-drafted players are excluded from
  pickability (existing `draftedPlayerIds` behavior kept).
- Club with eligible players who are all already drafted → counts as a dead spin.
- Re-spin timing: a re-spin is allowed any time before a player is confirmed into
  a slot (budget permitting) — including after the squad list is already showing.
- GK-only remaining: most squads carry 2–3 GKs, dead spins stay rare.

## Out of scope

- Results screen (Phase 5), sharing, per-match reveal animations.
- Bench/substitutes, in-match tactics.
