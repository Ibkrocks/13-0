import { create } from 'zustand'
import type {
  GamePhase,
  FormationName,
  FormationDefinition,
  DraftSlot,
  ClubSeason,
  MatchResult,
  SimulationResult,
} from '@/types/game'
import { getFormation } from '@/data/formations'

type GameStore = {
  // ── Phase ──────────────────────────────────────────────────────────────────
  phase: GamePhase
  setPhase: (phase: GamePhase) => void

  // ── Formation ──────────────────────────────────────────────────────────────
  selectedFormation: FormationDefinition | null
  selectFormation: (name: FormationName) => void

  // ── Draft ──────────────────────────────────────────────────────────────────
  draftSlots: DraftSlot[]           // the 11 slots, filled as drafting progresses
  currentSlotIndex: number          // which slot we're filling right now
  currentSpin: ClubSeason | null    // result of the latest spin
  setCurrentSpin: (cs: ClubSeason) => void
  draftPlayer: (playerId: string) => void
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
      currentSlotIndex: 0,
      phase: 'drafting',
    })
  },

  // ── Draft ──────────────────────────────────────────────────────────────────
  draftSlots: [],
  currentSlotIndex: 0,
  currentSpin: null,

  setCurrentSpin: (cs) => set({ currentSpin: cs }),

  draftPlayer: (playerId) => {
    const { currentSpin, draftSlots, currentSlotIndex } = get()
    if (!currentSpin) return

    const player = currentSpin.players.find((p) => p.id === playerId)
    if (!player) return

    const updatedSlots = draftSlots.map((slot, i) =>
      i === currentSlotIndex
        ? { ...slot, player, clubSeason: currentSpin }
        : slot
    )

    const nextIndex = currentSlotIndex + 1
    const isDone = nextIndex >= updatedSlots.length

    set({
      draftSlots: updatedSlots,
      currentSlotIndex: nextIndex,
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

    const updated = [...draftSlots]
    const playerA = updated[idxA].player
    const csA = updated[idxA].clubSeason
    updated[idxA] = { ...updated[idxA], player: updated[idxB].player, clubSeason: updated[idxB].clubSeason }
    updated[idxB] = { ...updated[idxB], player: playerA, clubSeason: csA }

    set({ draftSlots: updated })
  },

  // ── Simulation ─────────────────────────────────────────────────────────────
  simulationResult: null,
  setSimulationResult: (result) => set({ simulationResult: result, phase: 'results' }),

  // ── Reset ──────────────────────────────────────────────────────────────────
  resetGame: () =>
    set({
      phase: 'formation',
      selectedFormation: null,
      draftSlots: [],
      currentSlotIndex: 0,
      currentSpin: null,
      simulationResult: null,
    }),
}))
