'use client'
import { motion } from 'framer-motion'
import type { KnockoutTie, KnockoutRound } from '@/lib/resultsUtils'

const ALL_ROUNDS: { round: KnockoutRound; label: string }[] = [
  { round: 'R16', label: 'Round of 16' },
  { round: 'QF', label: 'Quarter-final' },
  { round: 'SF', label: 'Semi-final' },
  { round: 'Final', label: 'Final' },
]

type Props = {
  ties: KnockoutTie[]
  revealedCount: number // how many ties to show; pass ties.length in the summary
}

export default function KnockoutBracket({ ties, revealedCount }: Props) {
  return (
    <div className="gf-box" style={{ width: '100%' }}>
      {ALL_ROUNDS.map(({ round, label }) => {
        const tieIndex = ties.findIndex((t) => t.round === round)
        const tie = tieIndex >= 0 && tieIndex < revealedCount ? ties[tieIndex] : null
        const neverReached = tieIndex === -1
        const notes = tie
          ? [
              tie.round !== 'Final' ? `Legs ${tie.matches.map((m) => `${m.yourGoals}–${m.opponentGoals}`).join(', ')}` : '',
              tie.decidedBy === 'pens' ? (tie.won ? 'Won on penalties' : 'Lost on penalties') : '',
              tie.matches.some((m) => m.extraTime) ? 'After extra time' : '',
            ].filter(Boolean).join(' · ')
          : ''

        return (
          <div key={round} className={`gf-row ${tie ? (tie.won ? 'tie-won' : 'tie-lost') : ''}`}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="gf-row-sub">{label}</p>
              {tie ? (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                  <p style={{ fontWeight: 700 }}>{tie.opponent}</p>
                  {notes && <p className="gf-row-sub">{notes}</p>}
                </motion.div>
              ) : (
                <p className="gf-dim">{neverReached ? '–' : '…'}</p>
              )}
            </div>
            {tie && (
              <span className={`gf-score ${tie.won ? 'res-w' : 'res-l'}`}>
                {tie.round === 'Final' ? '' : 'agg '}{tie.aggMe}–{tie.aggOpp}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
