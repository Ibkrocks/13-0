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
