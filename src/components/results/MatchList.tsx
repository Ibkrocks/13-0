'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { MatchResult } from '@/types/game'
import { STAGE_LABELS } from '@/lib/resultsUtils'

type Props = {
  matches: MatchResult[]
  playerNames: Record<string, string>
}

function resultAccent(m: MatchResult): string {
  if (m.yourGoals > m.opponentGoals) return 'text-emerald-400'
  if (m.yourGoals < m.opponentGoals) return 'text-rose-400'
  return 'text-zinc-400'
}

function markers(m: MatchResult): string[] {
  const out: string[] = []
  if (m.extraTime) out.push('AET')
  if (m.penalties) out.push(m.penaltyWin ? 'Won on pens' : 'Lost on pens')
  if (m.aggregateOut) out.push('Out on aggregate')
  return out
}

export default function MatchList({ matches, playerNames }: Props) {
  const [expanded, setExpanded] = useState<number | null>(null)

  return (
    <div className="w-full max-w-md">
      <p className="text-zinc-600 text-xs uppercase tracking-widest mb-2">All Matches</p>
      <div className="rounded-xl border border-zinc-800 divide-y divide-zinc-800/60">
        {matches.map((m, i) => (
          <div key={m.stage}>
            <button
              onClick={() => setExpanded(expanded === i ? null : i)}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/[0.03] cursor-pointer"
            >
              <div className="flex-1 min-w-0">
                <p className="text-zinc-500 text-[10px] uppercase tracking-wide">{STAGE_LABELS[m.stage]}</p>
                <p className="text-white text-sm font-semibold truncate">{m.opponent}</p>
                {markers(m).length > 0 && (
                  <p className="text-zinc-500 text-[10px]">{markers(m).join(' · ')}</p>
                )}
              </div>
              <span className={`font-mono font-bold text-base ${resultAccent(m)}`}>
                {m.yourGoals}–{m.opponentGoals}
              </span>
            </button>
            <AnimatePresence>
              {expanded === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-3 flex flex-col gap-1">
                    {m.goals.length === 0 ? (
                      <p className="text-zinc-600 text-xs">No goals scored</p>
                    ) : (
                      m.goals.map((g, gi) => (
                        <p key={gi} className="text-zinc-400 text-xs">
                          ⚽ {playerNames[g.scorerId] ?? 'Unknown'}
                          {g.assistId && (
                            <span className="text-zinc-600"> ({playerNames[g.assistId] ?? 'Unknown'})</span>
                          )}
                        </p>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  )
}
