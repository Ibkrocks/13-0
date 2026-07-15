'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FORMATIONS } from '@/data/formations'
import { useGameStore } from '@/store/gameStore'
import type { FormationDefinition, FormationName } from '@/types/game'

// ─── Mini Pitch SVG ─────────────────────────────────────────────────────────

function MiniPitch({ formation, isSelected }: { formation: FormationDefinition; isSelected: boolean }) {
  const dotColor = isSelected ? '#ffffff' : '#a1a1aa'
  const dotGlow = isSelected ? 'rgba(255,255,255,0.5)' : 'transparent'

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      {/* Pitch outline */}
      <rect x="2" y="2" width="96" height="96" rx="2" fill="none" stroke="#3f3f46" strokeWidth="0.8" />

      {/* Centre line */}
      <line x1="2" y1="50" x2="98" y2="50" stroke="#3f3f46" strokeWidth="0.5" />

      {/* Centre circle */}
      <circle cx="50" cy="50" r="12" fill="none" stroke="#3f3f46" strokeWidth="0.5" />
      <circle cx="50" cy="50" r="1" fill="#3f3f46" />

      {/* Penalty areas */}
      <rect x="25" y="2" width="50" height="14" fill="none" stroke="#3f3f46" strokeWidth="0.4" />
      <rect x="25" y="84" width="50" height="14" fill="none" stroke="#3f3f46" strokeWidth="0.4" />

      {/* Goal areas */}
      <rect x="35" y="2" width="30" height="6" fill="none" stroke="#3f3f46" strokeWidth="0.3" />
      <rect x="35" y="92" width="30" height="6" fill="none" stroke="#3f3f46" strokeWidth="0.3" />

      {/* Player dots */}
      {formation.slots.map((slot) => (
        <g key={slot.id}>
          {/* Glow */}
          <circle
            cx={slot.x}
            cy={slot.y}
            r="3.5"
            fill={dotGlow}
            className="transition-all duration-300"
          />
          {/* Dot */}
          <circle
            cx={slot.x}
            cy={slot.y}
            r="2.2"
            fill={dotColor}
            className="transition-all duration-300"
          />
        </g>
      ))}
    </svg>
  )
}

// ─── Formation Card ─────────────────────────────────────────────────────────

function FormationCard({
  formation,
  isSelected,
  onClick,
}: {
  formation: FormationDefinition
  isSelected: boolean
  onClick: () => void
}) {
  // Count positions for the subtitle
  const positionCounts: Record<string, number> = {}
  formation.slots.forEach((s) => {
    positionCounts[s.position] = (positionCounts[s.position] || 0) + 1
  })

  return (
    <motion.button
      onClick={onClick}
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={`
        relative group cursor-pointer rounded-2xl p-5
        border transition-all duration-300 ease-out
        flex flex-col items-center gap-3
        ${isSelected
          ? 'border-white/80 bg-white/[0.06] shadow-[0_0_30px_rgba(255,255,255,0.08)]'
          : 'border-zinc-700/60 bg-zinc-900/50 hover:border-zinc-400/60 hover:bg-zinc-900/80'
        }
      `}
    >
      {/* Selected indicator */}
      <AnimatePresence>
        {isSelected && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="absolute top-3 right-3 w-5 h-5 rounded-full bg-white flex items-center justify-center"
          >
            <svg viewBox="0 0 16 16" className="w-3 h-3 text-zinc-950" fill="currentColor">
              <path d="M13.78 4.22a.75.75 0 010 1.06l-7.25 7.25a.75.75 0 01-1.06 0L2.22 9.28a.75.75 0 011.06-1.06L6 10.94l6.72-6.72a.75.75 0 011.06 0z" />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Formation name */}
      <h3 className={`
        text-2xl font-bold tracking-tight transition-colors duration-300
        ${isSelected ? 'text-white' : 'text-zinc-300 group-hover:text-white'}
      `}>
        {formation.name}
      </h3>

      {/* Mini pitch */}
      <div className="w-28 h-28 sm:w-32 sm:h-32">
        <MiniPitch formation={formation} isSelected={isSelected} />
      </div>

      {/* Position breakdown */}
      <div className="flex gap-1.5 flex-wrap justify-center">
        {Object.entries(positionCounts).map(([pos, count]) => (
          <span
            key={pos}
            className={`
              text-[10px] font-medium px-1.5 py-0.5 rounded-md tracking-wide
              ${isSelected
                ? 'bg-white/10 text-zinc-300'
                : 'bg-zinc-800 text-zinc-500 group-hover:text-zinc-400'
              }
            `}
          >
            {count}×{pos}
          </span>
        ))}
      </div>
    </motion.button>
  )
}

// ─── Formation Picker ───────────────────────────────────────────────────────

const DIFFICULTIES = [
  { id: 'easy',   label: 'Easy',   hint: '∞ re-spins' },
  { id: 'normal', label: 'Normal', hint: '3 re-spins' },
  { id: 'hard',   label: 'Hard',   hint: 'No re-spins' },
] as const

export default function FormationPicker() {
  const [hoveredFormation, setHoveredFormation] = useState<FormationName | null>(null)
  const [selectedFormation, setSelectedFormation] = useState<FormationName | null>(null)
  const selectFormation = useGameStore((s) => s.selectFormation)
  const difficulty = useGameStore((s) => s.difficulty)
  const setDifficulty = useGameStore((s) => s.setDifficulty)

  const handleConfirm = () => {
    if (!selectedFormation) return
    selectFormation(selectedFormation)
  }

  return (
    <main className="min-h-screen flex flex-col items-center px-4 py-12 sm:py-16">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="text-center mb-10 sm:mb-14"
      >
        {/* Logo / Title */}
        <h1 className="text-6xl sm:text-7xl md:text-8xl font-black tracking-tighter text-white mb-3">
          13
          <span className="inline-block mx-1 text-zinc-600">–</span>
          0
        </h1>

        {/* Subtitle */}
        <p className="text-zinc-500 text-base sm:text-lg font-medium tracking-wide">
          Build your dream XI. Go unbeaten.
        </p>

        {/* Divider */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <div className="h-px w-12 bg-gradient-to-r from-transparent to-zinc-700" />
          <span className="text-xs text-zinc-600 uppercase tracking-[0.2em] font-semibold">
            Choose Formation
          </span>
          <div className="h-px w-12 bg-gradient-to-l from-transparent to-zinc-700" />
        </div>
      </motion.div>

      {/* Formation Grid */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 max-w-2xl w-full"
      >
        {FORMATIONS.map((formation, index) => (
          <motion.div
            key={formation.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 * index, ease: 'easeOut' }}
            onMouseEnter={() => setHoveredFormation(formation.name)}
            onMouseLeave={() => setHoveredFormation(null)}
          >
            <FormationCard
              formation={formation}
              isSelected={selectedFormation === formation.name}
              onClick={() => setSelectedFormation(formation.name)}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Difficulty selector */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="mt-8 flex flex-col items-center gap-3"
      >
        <span className="text-xs text-zinc-600 uppercase tracking-[0.2em] font-semibold">
          Difficulty
        </span>
        <div className="flex rounded-xl border border-zinc-700/60 bg-zinc-900/50 p-1 gap-1">
          {DIFFICULTIES.map((d) => (
            <button
              key={d.id}
              onClick={() => setDifficulty(d.id)}
              className={`
                px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer
                ${difficulty === d.id
                  ? 'bg-white text-zinc-950'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }
              `}
            >
              <span className="block">{d.label}</span>
              <span className={`block text-[10px] font-normal ${difficulty === d.id ? 'text-zinc-600' : 'text-zinc-600'}`}>
                {d.hint}
              </span>
            </button>
          ))}
        </div>
      </motion.div>

      {/* CTA Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.7 }}
        className="mt-10 sm:mt-14"
      >
        <motion.button
          onClick={handleConfirm}
          disabled={!selectedFormation}
          whileHover={selectedFormation ? { scale: 1.04 } : {}}
          whileTap={selectedFormation ? { scale: 0.97 } : {}}
          className={`
            relative px-10 py-3.5 rounded-xl text-base font-semibold tracking-wide
            transition-all duration-300 ease-out overflow-hidden
            ${selectedFormation
              ? 'bg-white text-zinc-950 shadow-[0_0_40px_rgba(255,255,255,0.15)] hover:shadow-[0_0_50px_rgba(255,255,255,0.25)] cursor-pointer'
              : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
            }
          `}
        >
          {/* Shimmer effect when active */}
          {selectedFormation && (
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              transition={{
                repeat: Infinity,
                duration: 2.5,
                ease: 'easeInOut',
                repeatDelay: 1,
              }}
            />
          )}
          <span className="relative z-10">
            {selectedFormation ? `Lock in ${selectedFormation}` : 'Pick a Formation'}
          </span>
        </motion.button>
      </motion.div>

      {/* Footer accent */}
      <div className="fixed bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-zinc-800 to-transparent" />
    </main>
  )
}
