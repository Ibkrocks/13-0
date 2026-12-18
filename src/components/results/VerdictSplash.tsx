'use client'
import { motion } from 'framer-motion'
import type { SimulationResult } from '@/types/game'
import { exitLabel } from '@/lib/resultsUtils'

type Props = {
  result: SimulationResult
  condensed?: boolean
}

export default function VerdictSplash({ result, condensed = false }: Props) {
  const { is13and0, outcome, exitStage } = result

  let kicker: string
  let headline: string
  let gold = false
  if (is13and0) {
    kicker = 'Perfect season'
    headline = '13–0'
    gold = true
  } else if (outcome === 'champion') {
    kicker = 'Champions of Europe'
    headline = 'Champions'
    gold = true
  } else {
    kicker = 'Knocked out'
    headline = exitLabel(exitStage ?? 'group_6')
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: condensed ? 1 : 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className={`verdict ${gold ? 'gold' : ''} ${condensed ? 'small' : ''}`}
    >
      <p className="verdict-kicker">{kicker}</p>
      <p className="verdict-head">{headline}</p>
      {is13and0 && !condensed && <p className="verdict-line">Thirteen games. Thirteen wins. Immortal.</p>}
    </motion.div>
  )
}
