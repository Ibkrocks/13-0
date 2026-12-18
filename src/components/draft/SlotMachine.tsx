'use client'
import { useState, useRef, useEffect } from 'react'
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

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current) }, [])

  const spin = () => {
    if (disabled || spinState !== 'idle') return

    const target = getRandomClubSeason()
    const targetLabel = `${target.club} · ${target.season}`

    setSpinState('spinning')
    setResult(null)

    // Acceleration schedule: [intervalMs, count] pairs. Fast → medium → slow → stop
    const schedule: [number, number][] = [
      [50, 12],
      [100, 6],
      [180, 4],
      [300, 3],
    ]

    let scheduleIndex = 0
    let iterationsLeft = schedule[0][1]

    const tick = () => {
      const labels = allLabels.current
      setDisplayLabel(labels[Math.floor(Math.random() * labels.length)])
      iterationsLeft--

      if (iterationsLeft <= 0) {
        scheduleIndex++
        if (scheduleIndex >= schedule.length) {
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
    <div className="sm">
      <div className="sm-window">
        <AnimatePresence mode="wait">
          {spinState === 'idle' && (
            <motion.button
              key="spin-btn"
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              whileTap={{ scale: 0.97 }}
              onClick={spin}
              disabled={disabled}
              className="gf-go sm-spin"
            >
              Spin
            </motion.button>
          )}

          {spinState === 'spinning' && (
            <motion.p key="cycling" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="sm-label">
              {displayLabel}
            </motion.p>
          )}

          {spinState === 'landed' && result && (
            <motion.div
              key="landed"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="sm-result"
            >
              <p className="sm-club">{result.club}</p>
              <p className="gf-dim sm-sub">{result.season} · {result.country}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className="gf-dim sm-hint">Spin for a random Champions League squad</p>
    </div>
  )
}
