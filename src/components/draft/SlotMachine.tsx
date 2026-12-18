'use client'
import { useState, useRef, useEffect, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getRandomClubSeason, getAllClubSeasonLabels } from '@/lib/spinLogic'
import type { ClubSeason } from '@/types/game'

type Props = {
  onLanded: (cs: ClubSeason) => void
  disabled?: boolean
  tip?: ReactNode // shown under the machine
}

type SpinState = 'idle' | 'spinning' | 'landed'

export default function SlotMachine({ onLanded, disabled, tip }: Props) {
  const [spinState, setSpinState] = useState<SpinState>('idle')
  const [displayLabel, setDisplayLabel] = useState<string>('')
  const [result, setResult] = useState<ClubSeason | null>(null)
  const allLabels = useRef(getAllClubSeasonLabels())
  // One spin at a time. A ref (not state) so a second click in the same
  // frame, e.g. on the Spin button while it fades out, can't start another.
  const spinningRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
  }, [])

  const spin = () => {
    if (disabled || spinningRef.current) return
    spinningRef.current = true

    const target = getRandomClubSeason()
    setSpinState('spinning')
    setResult(null)

    // Delay before each label flip: fast → medium → slow → stop
    const delays = [
      ...Array<number>(12).fill(50),
      ...Array<number>(6).fill(100),
      ...Array<number>(4).fill(180),
      ...Array<number>(3).fill(300),
    ]
    let step = 0

    const tick = () => {
      if (step < delays.length) {
        const labels = allLabels.current
        setDisplayLabel(labels[Math.floor(Math.random() * labels.length)])
        timerRef.current = setTimeout(tick, delays[step++])
        return
      }
      timerRef.current = null
      setDisplayLabel(`${target.club} · ${target.season}`)
      setResult(target)
      setSpinState('landed')
      onLanded(target)
    }
    tick()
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
      {tip && <p className="gf-tip">{tip}</p>}
    </div>
  )
}
