'use client'
import { motion } from 'framer-motion'
import type { DraftSlot } from '@/types/game'
import { ratingColor } from '@/lib/positionUtils'

// Deterministic colour per club name
const CLUB_COLORS = [
  '#ef4444', '#3b82f6', '#f59e0b', '#10b981',
  '#8b5cf6', '#ec4899', '#14b8a6', '#f97316',
]
function clubColor(name: string): string {
  const hash = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return CLUB_COLORS[hash % CLUB_COLORS.length]
}

type Props = {
  slot: DraftSlot
  x: number          // 0–100 percentage from left
  y: number          // 0–100 percentage from top
  isSelected: boolean
  dimmed?: boolean   // not a valid swap target for the current selection
  onTap: () => void
}

export default function PlayerNode({ slot, x, y, isSelected, dimmed = false, onTap }: Props) {
  if (!slot.player) return null

  const lastName = slot.player.name.split(' ').at(-1) ?? slot.player.name
  const color = clubColor(slot.clubSeason?.club ?? '')
  const rating = slot.player.rating

  return (
    <motion.button
      onClick={onTap}
      animate={isSelected ? { scale: 1.12, opacity: 1 } : { scale: 1, opacity: dimmed ? 0.35 : 1 }}
      whileTap={dimmed ? {} : { scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      style={{ left: `${x}%`, top: `${y}%` }}
      className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 z-10 select-none ${dimmed ? 'cursor-not-allowed' : 'cursor-pointer'}`}
    >
      {/* Main pill */}
      <div
        className={`
          flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-semibold
          whitespace-nowrap backdrop-blur-sm transition-colors duration-150
          ${isSelected
            ? 'bg-white border-white text-zinc-950 shadow-[0_0_14px_rgba(255,255,255,0.55)]'
            : 'bg-zinc-900/90 border-zinc-600 text-white'
          }
        `}
      >
        {/* Club colour dot */}
        <span
          className="w-2 h-2 rounded-full flex-shrink-0"
          style={{ background: isSelected ? '#0a0a0a' : color }}
        />

        {/* Rating */}
        <span className={`font-bold tabular-nums ${isSelected ? 'text-zinc-950' : ratingColor(rating).split(' ')[0]}`}>
          {rating}
        </span>

        {/* Last name */}
        <span className="max-w-[72px] truncate">{lastName}</span>
      </div>

      {/* Slot position label */}
      <span className={`text-[10px] font-mono leading-none ${isSelected ? 'text-white' : 'text-zinc-500'}`}>
        {slot.position}
      </span>
    </motion.button>
  )
}
