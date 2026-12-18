'use client'
import { useEffect } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'
import FormationPicker from '@/components/formation/FormationPicker'
import DraftScreen from '@/components/draft/DraftScreen'
import ReorderScreen from '@/components/reorder/ReorderScreen'
import SimulateScreen from '@/components/simulate/SimulateScreen'
import ResultsScreen from '@/components/results/ResultsScreen'
import type { GamePhase } from '@/types/game'

const SCREENS: Record<GamePhase, () => React.ReactElement | null> = {
  formation: FormationPicker,
  drafting: DraftScreen,
  reordering: ReorderScreen,
  simulating: SimulateScreen,
  results: ResultsScreen,
}

export default function Home() {
  const phase = useGameStore((s) => s.phase)
  const reduceMotion = useReducedMotion()
  const Screen = SCREENS[phase]

  // Each screen starts at the top (matters on phones, where pages scroll)
  useEffect(() => { window.scrollTo(0, 0) }, [phase])

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={phase}
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.015, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985, transition: { duration: 0.18, ease: 'easeIn' } }}
      >
        <Screen />
      </motion.div>
    </AnimatePresence>
  )
}
