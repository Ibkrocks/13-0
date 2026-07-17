'use client'
import { motion } from 'framer-motion'
import type { DraftSlot, Player } from '@/types/game'
import { POSITION_LABELS, ratingColor } from '@/lib/positionUtils'
import { isEligibleForSlot } from '@/lib/eligibility'

type Props = {
  player: Player
  draftSlots: DraftSlot[]
  onChoose: (slotId: string) => void
  onCancel: () => void
}

export default function SlotChooser({ player, draftSlots, onChoose, onCancel }: Props) {
  const options = draftSlots.filter(
    (s) => s.player === null && isEligibleForSlot(player, s.position)
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="w-full max-w-md flex flex-col items-center gap-3"
    >
      {/* Who's being placed */}
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-lg border flex items-center justify-center font-bold text-sm ${ratingColor(player.rating)}`}>
          {player.rating}
        </div>
        <p className="text-white font-semibold">{player.name}</p>
      </div>
      <p className="text-zinc-400 text-sm">Where should he play?</p>

      {/* Eligible empty slots */}
      <div className="flex flex-wrap justify-center gap-2 w-full">
        {options.map((slot) => (
          <motion.button
            key={slot.slotId}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onChoose(slot.slotId)}
            className="px-5 py-3 rounded-xl border border-zinc-600 bg-zinc-800/60 hover:border-white/50 cursor-pointer flex flex-col items-center min-w-[96px]"
          >
            <span className="text-white font-bold text-sm font-mono">{slot.position}</span>
            <span className="text-zinc-500 text-xs">{POSITION_LABELS[slot.position]}</span>
          </motion.button>
        ))}
      </div>

      <button
        onClick={onCancel}
        className="text-zinc-500 text-xs underline underline-offset-4 hover:text-zinc-300 cursor-pointer mt-1"
      >
        ← Back to squad
      </button>
    </motion.div>
  )
}
