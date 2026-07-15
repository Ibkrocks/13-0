'use client'
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'
import { runSimulation } from '@/lib/simulation'

const LOADING_LINES = [
  'Selecting group stage opponents…',
  'Simulating group stage…',
  'Drawing knockout bracket…',
  'Simulating Round of 16…',
  'Quarter-finals…',
  'Semi-finals…',
  'The final…',
]

export default function SimulateScreen() {
  const { draftSlots, setSimulationResult } = useGameStore()
  const [lineIndex, setLineIndex] = useState(0)

  useEffect(() => {
    // Run simulation immediately and store result
    const result = runSimulation(draftSlots)

    // Cycle through loading lines for drama, then reveal
    const totalDuration = 2800
    const lineInterval = totalDuration / LOADING_LINES.length

    const interval = setInterval(() => {
      setLineIndex((i) => Math.min(i + 1, LOADING_LINES.length - 1))
    }, lineInterval)

    const timeout = setTimeout(() => {
      clearInterval(interval)
      console.log('Simulation Result:', result)
      setSimulationResult(result)
    }, totalDuration)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center gap-8 px-4">
      {/* Title */}
      <h1 className="text-white font-bold text-3xl tracking-tight">13-0</h1>

      {/* Pulsing orb */}
      <motion.div
        animate={{ scale: [1, 1.08, 1], opacity: [0.6, 1, 0.6] }}
        transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
        className="w-20 h-20 rounded-full bg-white/10 border border-white/20 flex items-center justify-center"
      >
        <div className="w-8 h-8 rounded-full bg-white/30" />
      </motion.div>

      {/* Cycling status line */}
      <div className="h-6 flex items-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={lineIndex}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="text-zinc-400 text-sm text-center"
          >
            {LOADING_LINES[lineIndex]}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Progress dots */}
      <div className="flex gap-1.5">
        {LOADING_LINES.map((_, i) => (
          <motion.div
            key={i}
            animate={{ opacity: i <= lineIndex ? 1 : 0.2 }}
            className="w-1.5 h-1.5 rounded-full bg-white"
          />
        ))}
      </div>
    </div>
  )
}
