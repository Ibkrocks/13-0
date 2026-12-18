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
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [phase])

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={phase}
        // The new screen builds itself in with CSS (see "Motion" in globals.css);
        // this wrapper only handles the quick exit of the old one.
        initial={reduceMotion ? { opacity: 0 } : false}
        animate={{ opacity: 1, scale: 1, transition: { duration: 0.25 } }}
        exit={reduceMotion
          ? { opacity: 0, transition: { duration: 0.15 } }
          : { opacity: 0, scale: 0.97, filter: 'blur(3px)', transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
      >
        <Screen />
      </motion.div>
    </AnimatePresence>
  )
}
