'use client'
import { motion } from 'framer-motion'
import type { KnockoutTie, KnockoutRound } from '@/lib/resultsUtils'

const ALL_ROUNDS: { round: KnockoutRound; label: string }[] = [
  { round: 'R16', label: 'Round of 16' },
  { round: 'QF', label: 'Quarter-Final' },
  { round: 'SF', label: 'Semi-Final' },
  { round: 'Final', label: 'Final' },
]

type Props = {
  ties: KnockoutTie[]
  revealedCount: number   // how many ties to show; pass ties.length in the summary
}

export default function KnockoutBracket({ ties, revealedCount }: Props) {
  return (
    <div className="w-full max-w-md flex flex-col gap-2">
      {ALL_ROUNDS.map(({ round, label }) => {
        const tieIndex = ties.findIndex((t) => t.round === round)
        const tie = tieIndex >= 0 && tieIndex < revealedCount ? ties[tieIndex] : null
        const neverReached = tieIndex === -1

        return (
          <div
            key={round}
            className={`rounded-xl border px-4 py-3 ${
              tie
                ? tie.won
                  ? 'border-emerald-500/30 bg-emerald-500/[0.04]'
                  : 'border-rose-500/30 bg-rose-500/[0.04]'
                : 'border-zinc-800/60'
            }`}
          >
            <p className="text-zinc-500 text-[10px] uppercase tracking-widest mb-1">{label}</p>
            {tie ? (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <div className="flex items-center justify-between">
                  <p className="text-white text-sm font-semibold truncate">{tie.opponent}</p>
                  <p className={`font-mono font-bold ${tie.won ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {tie.round === 'Final' ? `${tie.aggMe}–${tie.aggOpp}` : `agg ${tie.aggMe}–${tie.aggOpp}`}
                  </p>
                </div>
                <p className="text-zinc-500 text-xs mt-0.5">
                  {tie.round !== 'Final' &&
                    `Legs: ${tie.matches.map((m) => `${m.yourGoals}–${m.opponentGoals}`).join(', ')}`}
                  {tie.decidedBy === 'pens' && (tie.won ? ' · won on penalties' : ' · lost on penalties')}
                  {tie.matches.some((m) => m.extraTime) && ' · after extra time'}
                </p>
              </motion.div>
            ) : (
              <p className="text-zinc-700 text-sm">{neverReached ? '—' : '…'}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
