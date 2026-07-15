'use client'
import { motion } from 'framer-motion'
import type { Player } from '@/types/game'
import { POSITION_LABELS, ratingColor } from '@/lib/positionUtils'
import { getEligiblePositions } from '@/lib/eligibility'

export type PickState = 'pickable' | 'ineligible' | 'taken'

type Props = {
  player: Player
  pickState: PickState
  onPick: (id: string) => void
}

export default function PlayerCard({ player, pickState, onPick }: Props) {
  const pickable = pickState === 'pickable'
  const eligible = getEligiblePositions(player)

  return (
    <motion.button
      whileHover={pickable ? { x: 4, backgroundColor: 'rgba(255,255,255,0.06)' } : {}}
      whileTap={pickable ? { scale: 0.98 } : {}}
      onClick={() => pickable && onPick(player.id)}
      disabled={!pickable}
      className={`
        w-full flex items-center gap-4 px-4 py-3 rounded-xl border text-left transition-colors
        ${pickable
          ? 'border-zinc-600 bg-zinc-800/60 hover:border-white/40 cursor-pointer'
          : 'border-zinc-800 opacity-40 cursor-not-allowed bg-transparent'
        }
      `}
    >
      {/* Pickable indicator */}
      <div
        className="w-1.5 self-stretch rounded-full flex-shrink-0"
        style={{ background: pickable ? 'white' : 'transparent' }}
      />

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

      {/* Eligible position badges / status tag */}
      {pickState === 'taken' ? (
        <div className="text-xs font-mono px-2 py-0.5 rounded border flex-shrink-0 text-zinc-500 border-zinc-700">
          Drafted
        </div>
      ) : pickState === 'ineligible' ? (
        <div className="text-xs px-2 py-0.5 rounded border flex-shrink-0 text-zinc-600 border-zinc-800">
          No open slot
        </div>
      ) : (
        <div className="flex gap-1 flex-shrink-0">
          {eligible.map((pos) => (
            <span key={pos} className="text-xs font-mono px-1.5 py-0.5 rounded border text-white border-white/30 bg-white/10">
              {pos}
            </span>
          ))}
        </div>
      )}
    </motion.button>
  )
}
