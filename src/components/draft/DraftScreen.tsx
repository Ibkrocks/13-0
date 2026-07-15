'use client'
import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'
import { getEligiblePositions } from '@/lib/eligibility'
import type { ClubSeason, Player } from '@/types/game'
import SlotMachine from './SlotMachine'
import PlayerList from './PlayerList'
import SlotChooser from './SlotChooser'
import DraftProgress from './DraftProgress'

export default function DraftScreen() {
  const {
    draftSlots,
    setCurrentSpin,
    draftPlayerToSlot,
    respinsLeft,
    spendRespin,
    clearSpin,
  } = useGameStore()

  const [landedCS, setLandedCS] = useState<ClubSeason | null>(null)
  const [chosenPlayer, setChosenPlayer] = useState<Player | null>(null)
  const [machineKey, setMachineKey] = useState(0)

  const filledCount = draftSlots.filter((s) => s.player !== null).length

  // Dedupe by name, not id — the same person has a different id per club-season
  const draftedPlayerNames = useMemo(
    () => new Set(draftSlots.filter((s) => s.player !== null).map((s) => s.player!.name)),
    [draftSlots]
  )

  const emptyPositions = useMemo(
    () => draftSlots.filter((s) => s.player === null).map((s) => s.position),
    [draftSlots]
  )

  // Dead spin: nobody in the landed squad can fill any open slot
  const isDeadSpin = useMemo(() => {
    if (!landedCS) return false
    const emptySet = new Set(emptyPositions)
    return !landedCS.players.some(
      (p) =>
        !draftedPlayerNames.has(p.name) &&
        getEligiblePositions(p).some((pos) => emptySet.has(pos))
    )
  }, [landedCS, emptyPositions, draftedPlayerNames])

  const resetMachine = () => {
    setLandedCS(null)
    setChosenPlayer(null)
    setMachineKey((k) => k + 1)
  }

  const handleLanded = (cs: ClubSeason) => {
    setLandedCS(cs)
    setCurrentSpin(cs)
  }

  const handlePickPlayer = (playerId: string) => {
    const player = landedCS?.players.find((p) => p.id === playerId)
    if (player) setChosenPlayer(player)
  }

  const handleChooseSlot = (slotId: string) => {
    if (!chosenPlayer) return
    draftPlayerToSlot(chosenPlayer.id, slotId)
    resetMachine()
  }

  const handleRespin = () => {
    spendRespin()
    resetMachine()
  }

  const handleDeadSpin = () => {
    clearSpin()
    resetMachine()
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center px-4 py-8 gap-6">

      {/* Header */}
      <div className="flex items-center justify-between w-full max-w-md">
        <h1 className="text-white font-bold text-2xl tracking-tight">13–0</h1>
        <p className="text-zinc-500 text-sm font-mono">
          {filledCount} / {draftSlots.length} drafted
        </p>
      </div>

      {/* Prompt */}
      <div className="text-center">
        <p className="text-zinc-400 text-xs uppercase tracking-widest mb-1">Drafting</p>
        <p className="text-white font-bold text-3xl">
          {landedCS ? landedCS.club : 'Spin for a club'}
        </p>
        <p className="text-zinc-600 text-xs font-mono mt-1">
          {landedCS ? `${landedCS.season} · ${landedCS.country}` : `${draftSlots.length - filledCount} slots to fill`}
        </p>
      </div>

      {/* Slot machine — hidden once we're placing a player */}
      {!chosenPlayer && (
        <SlotMachine key={machineKey} onLanded={handleLanded} disabled={!!landedCS} />
      )}

      {/* After landing: dead spin notice OR squad list OR slot chooser */}
      <AnimatePresence mode="wait">
        {landedCS && isDeadSpin && (
          <motion.div
            key="dead-spin"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="flex flex-col items-center gap-3"
          >
            <p className="text-zinc-400 text-sm text-center">
              No one at <span className="text-white font-semibold">{landedCS.club}</span> can
              fill your open slots — free re-spin.
            </p>
            <button
              onClick={handleDeadSpin}
              className="px-8 py-3 rounded-xl bg-white text-zinc-950 font-bold tracking-wide cursor-pointer hover:bg-zinc-100 active:scale-95 transition-all"
            >
              Spin again (free)
            </button>
          </motion.div>
        )}

        {landedCS && !isDeadSpin && !chosenPlayer && (
          <motion.div
            key="squad"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="w-full flex flex-col items-center gap-3"
          >
            <p className="text-zinc-400 text-sm">
              Pick a player for one of your open slots
            </p>

            <PlayerList
              clubSeason={landedCS}
              emptyPositions={emptyPositions}
              draftedPlayerNames={draftedPlayerNames}
              onPick={handlePickPlayer}
            />

            {/* Optional re-spin */}
            {respinsLeft > 0 && (
              <button
                onClick={handleRespin}
                className="text-zinc-400 text-xs underline underline-offset-4 hover:text-white cursor-pointer"
              >
                Re-spin ({Number.isFinite(respinsLeft) ? `${respinsLeft} left` : '∞'})
              </button>
            )}
          </motion.div>
        )}

        {chosenPlayer && (
          <SlotChooser
            key="slot-chooser"
            player={chosenPlayer}
            draftSlots={draftSlots}
            onChoose={handleChooseSlot}
            onCancel={() => setChosenPlayer(null)}
          />
        )}
      </AnimatePresence>

      {/* Draft progress tracker */}
      <div className="mt-auto pt-4 w-full flex flex-col items-center gap-2">
        <p className="text-zinc-600 text-xs uppercase tracking-widest">Your XI</p>
        <DraftProgress slots={draftSlots} />
      </div>
    </div>
  )
}
