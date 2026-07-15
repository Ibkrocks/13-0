'use client'
import { motion } from 'framer-motion'
import type { Player, Position } from '@/types/game'
import { POSITION_LABELS, ratingColor, isExactMatch, isGroupMatch } from '@/lib/positionUtils'

type Props = {
  player: Player
  slotPosition: Position
  onPick: (id: string) => void
  alreadyDrafted: boolean
}

export default function PlayerCard({ player, slotPosition, onPick, alreadyDrafted }: Props) {
  const exact = isExactMatch(player.position, slotPosition)
  const group = !exact && isGroupMatch(player.position, slotPosition)

  return (
    <motion.button
      whileHover={alreadyDrafted ? {} : { x: 4, backgroundColor: 'rgba(255,255,255,0.06)' }}
      whileTap={alreadyDrafted ? {} : { scale: 0.98 }}
      onClick={() => !alreadyDrafted && onPick(player.id)}
      disabled={alreadyDrafted}
      className={`
        w-full flex items-center gap-4 px-4 py-3 rounded-xl border text-left transition-colors
        ${alreadyDrafted
          ? 'border-zinc-800 opacity-40 cursor-not-allowed bg-transparent'
          : exact
            ? 'border-zinc-600 bg-zinc-800/60 hover:border-white/40 cursor-pointer'
            : 'border-zinc-700/60 bg-zinc-900/60 hover:border-zinc-500 cursor-pointer'
        }
      `}
    >
      {/* Position match indicator */}
      <div className="w-1.5 self-stretch rounded-full flex-shrink-0"
        style={{
          background: alreadyDrafted ? 'transparent'
            : exact ? 'white'
            : group ? '#71717a'
            : 'transparent'
        }} />

      {/* Rating badge */}
      <div className={`w-10 h-10 rounded-lg border flex items-center justify-center font-bold text-sm flex-shrink-0 ${ratingColor(player.rating)}`}>
        {player.rating}
      </div>

      {/* Player info */}
      <div className="flex-1 min-w-0">
        <p className="text-white font-semibold text-sm truncate">{player.name}</p>
        <p className="text-zinc-500 text-xs">{POSITION_LABELS[player.position]} · {player.nationality}</p>
      </div>

      {/* CL appearances */}
      <div className="text-zinc-500 text-xs flex-shrink-0">
        {player.cl_appearances} apps
      </div>

      {/* Position badge */}
      <div className={`text-xs font-mono px-2 py-0.5 rounded border flex-shrink-0 ${exact ? 'text-white border-white/30 bg-white/10' : 'text-zinc-500 border-zinc-700'}`}>
        {player.position}
      </div>
    </motion.button>
  )
}
