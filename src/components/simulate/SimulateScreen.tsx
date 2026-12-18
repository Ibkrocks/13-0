'use client'
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'
import { runSimulation } from '@/lib/simulation'
import GameFrame from '@/components/ui/GameFrame'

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
    const result = runSimulation(draftSlots)

    // Cycle through loading lines for drama, then reveal
    const totalDuration = 2800
    const lineInterval = totalDuration / LOADING_LINES.length

    const interval = setInterval(() => {
      setLineIndex((i) => Math.min(i + 1, LOADING_LINES.length - 1))
    }, lineInterval)

    const timeout = setTimeout(() => {
      clearInterval(interval)
      setSimulationResult(result)
    }, totalDuration)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <GameFrame>
      <div className="gf-center">
        <div className="gf-logo" style={{ fontSize: 'calc(var(--u) * 6.4)' }}>13–0</div>
        <motion.div
          className="sim-ball"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
        />
        <div className="sim-line" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.p
              key={lineIndex}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
            >
              {LOADING_LINES[lineIndex]}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="sim-bar">
          <motion.i animate={{ width: `${((lineIndex + 1) / LOADING_LINES.length) * 100}%` }} transition={{ duration: 0.35 }} />
        </div>
      </div>
    </GameFrame>
  )
}
