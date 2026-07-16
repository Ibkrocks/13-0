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
  let accent: string
  let glow = ''

  if (is13and0) {
    kicker = 'PERFECT SEASON'
    headline = '13–0'
    accent = 'text-yellow-400'
    glow = 'drop-shadow-[0_0_30px_rgba(250,204,21,0.45)]'
  } else if (outcome === 'champion') {
    kicker = 'CHAMPIONS OF EUROPE'
    headline = '🏆'
    accent = 'text-white'
    glow = 'drop-shadow-[0_0_24px_rgba(255,255,255,0.35)]'
  } else {
    kicker = 'KNOCKED OUT'
    headline = exitLabel(exitStage ?? 'group_6')
    accent = 'text-zinc-300'
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: condensed ? 1 : 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="flex flex-col items-center gap-1 text-center"
    >
      <p className={`uppercase tracking-[0.3em] font-semibold ${condensed ? 'text-xs' : 'text-sm'} ${is13and0 ? 'text-yellow-500/80' : 'text-zinc-500'}`}>
        {kicker}
      </p>
      <p className={`font-black tracking-tight ${accent} ${glow} ${condensed ? 'text-4xl' : 'text-7xl'}`}>
        {headline}
      </p>
      {is13and0 && !condensed && (
        <p className="text-zinc-400 text-sm mt-2">Thirteen games. Thirteen wins. Immortal.</p>
      )}
    </motion.div>
  )
}
