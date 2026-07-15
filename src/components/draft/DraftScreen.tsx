'use client'
import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'
import { POSITION_LABELS } from '@/lib/positionUtils'
import type { ClubSeason } from '@/types/game'
import SlotMachine from './SlotMachine'
import PlayerList from './PlayerList'
import DraftProgress from './DraftProgress'

export default function DraftScreen() {
  const {
    draftSlots,
    currentSlotIndex,
    setCurrentSpin,
    draftPlayer,
  } = useGameStore()

  const [landedCS, setLandedCS] = useState<ClubSeason | null>(null)
  const [machineKey, setMachineKey] = useState(0) // forces SlotMachine remount after pick

  const currentSlot = draftSlots[currentSlotIndex]

  // Derive set of already-drafted player IDs
  const draftedPlayerIds = useMemo(() => {
    return new Set(
      draftSlots
        .filter((s) => s.player !== null)
        .map((s) => s.player!.id)
    )
  }, [draftSlots])

  const handleLanded = (cs: ClubSeason) => {
    setLandedCS(cs)
    setCurrentSpin(cs)
  }

  const handlePick = (playerId: string) => {
    draftPlayer(playerId)
    setLandedCS(null)
    setMachineKey((k) => k + 1) // reset slot machine
  }

  if (!currentSlot) return null

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center px-4 py-8 gap-6">

      {/* Header */}
      <div className="flex items-center justify-between w-full max-w-md">
        <h1 className="text-white font-bold text-2xl tracking-tight">13–0</h1>
        <p className="text-zinc-500 text-sm font-mono">
          {currentSlotIndex + 1} / {draftSlots.length}
        </p>
      </div>

      {/* Current position prompt */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlotIndex}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.3 }}
          className="text-center"
        >
          <p className="text-zinc-400 text-xs uppercase tracking-widest mb-1">Drafting</p>
          <p className="text-white font-bold text-3xl">{POSITION_LABELS[currentSlot.position]}</p>
          <p className="text-zinc-600 text-xs font-mono mt-1">{currentSlot.position}</p>
        </motion.div>
      </AnimatePresence>

      {/* Slot machine */}
      <SlotMachine
        key={machineKey}
        onLanded={handleLanded}
        disabled={!!landedCS}
      />

      {/* Player list — shown after spin lands */}
      <AnimatePresence>
        {landedCS && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="w-full flex flex-col items-center gap-3"
          >
            {/* Instruction */}
            <p className="text-zinc-400 text-sm">
              Pick one player to play <span className="text-white font-semibold">{POSITION_LABELS[currentSlot.position]}</span>
            </p>

            <PlayerList
              clubSeason={landedCS}
              slotPosition={currentSlot.position}
              draftedPlayerIds={draftedPlayerIds}
              onPick={handlePick}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Draft progress tracker */}
      <div className="mt-auto pt-4 w-full flex flex-col items-center gap-2">
        <p className="text-zinc-600 text-xs uppercase tracking-widest">Your XI</p>
        <DraftProgress slots={draftSlots} currentSlotIndex={currentSlotIndex} />
      </div>
    </div>
  )
}
