'use client'
import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getRandomClubSeason, getAllClubSeasonLabels } from '@/lib/spinLogic'
import type { ClubSeason } from '@/types/game'

type Props = {
  onLanded: (cs: ClubSeason) => void
  disabled?: boolean
}

type SpinState = 'idle' | 'spinning' | 'landed'

export default function SlotMachine({ onLanded, disabled }: Props) {
  const [spinState, setSpinState] = useState<SpinState>('idle')
  const [displayLabel, setDisplayLabel] = useState<string>('')
  const [result, setResult] = useState<ClubSeason | null>(null)
  const allLabels = useRef(getAllClubSeasonLabels())
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const spin = () => {
    if (disabled || spinState !== 'idle') return

    const target = getRandomClubSeason()
    const targetLabel = `${target.club} · ${target.season}`

    setSpinState('spinning')
    setResult(null)

    // Acceleration schedule: [intervalMs, count] pairs
    // Fast → medium → slow → stop
    const schedule: [number, number][] = [
      [50, 12],
      [100, 6],
      [180, 4],
      [300, 3],
    ]

    let scheduleIndex = 0
    let iterationsLeft = schedule[0][1]

    const tick = () => {
      // Show a random label while spinning
      const labels = allLabels.current
      setDisplayLabel(labels[Math.floor(Math.random() * labels.length)])
      iterationsLeft--

      if (iterationsLeft <= 0) {
        scheduleIndex++
        if (scheduleIndex >= schedule.length) {
          // Done — show result
          if (intervalRef.current) clearInterval(intervalRef.current)
          setDisplayLabel(targetLabel)
          setResult(target)
          setSpinState('landed')
          onLanded(target)
          return
        }
        if (intervalRef.current) clearInterval(intervalRef.current)
        const [nextMs, nextCount] = schedule[scheduleIndex]
        iterationsLeft = nextCount
        intervalRef.current = setInterval(tick, nextMs)
      }
    }

    intervalRef.current = setInterval(tick, schedule[0][0])
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      {/* The machine */}
      <div className="relative w-full max-w-md h-28 flex items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 overflow-hidden">

        {/* Scanline decoration */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)' }} />

        <AnimatePresence mode="wait">
          {spinState === 'idle' && (
            <motion.button
              key="spin-btn"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              onClick={spin}
              disabled={disabled}
              className="px-10 py-3 rounded-xl bg-white text-zinc-950 font-bold text-xl tracking-widest uppercase disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Spin
            </motion.button>
          )}

          {spinState === 'spinning' && (
            <motion.p
              key="cycling"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-zinc-300 text-lg font-mono font-bold text-center px-4"
            >
              {displayLabel}
            </motion.p>
          )}

          {spinState === 'landed' && result && (
            <motion.div
              key="landed"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="flex flex-col items-center gap-1"
            >
              <p className="text-white font-bold text-2xl text-center">{result.club}</p>
              <p className="text-zinc-400 text-sm tracking-widest uppercase">{result.season} · {result.country}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
