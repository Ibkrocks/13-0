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
import { isEligibleForSlot } from '@/lib/eligibility'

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
    if (!isEligibleForSlot(player, draftSlots[idx].position)) return
    // Same person can appear under multiple club-seasons with different ids —
    // dedupe by name so e.g. Schweinsteiger 2012-13 and 2013-14 can't both be drafted
    if (draftSlots.some((s) => s.player?.id === playerId || s.player?.name === player.name)) return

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
    if (a.player && !isEligibleForSlot(a.player, b.position)) return
    if (b.player && !isEligibleForSlot(b.player, a.position)) return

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
