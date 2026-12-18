'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { MatchResult } from '@/types/game'
import { STAGE_LABELS } from '@/lib/resultsUtils'

type Props = {
  matches: MatchResult[]
  playerNames: Record<string, string>
}

export function resultClass(m: MatchResult): string {
  if (m.yourGoals > m.opponentGoals) return 'res-w'
  if (m.yourGoals < m.opponentGoals) return 'res-l'
  return 'res-d'
}

function markers(m: MatchResult): string[] {
  const out: string[] = []
  if (m.extraTime) out.push('AET')
  if (m.penalties) out.push(m.penaltyWin ? 'Won on pens' : 'Lost on pens')
  if (m.aggregateOut) out.push('Out on aggregate')
  return out
}

/** Every match; tap one to see who scored. */
export default function MatchList({ matches, playerNames }: Props) {
  const [expanded, setExpanded] = useState<number | null>(null)

  return (
    <div>
      <p className="gf-h">All matches · tap for scorers</p>
      <div className="gf-box">
        {matches.map((m, i) => (
          <div key={m.stage} className="gf-match">
            <button
              type="button"
              onClick={() => setExpanded(expanded === i ? null : i)}
              aria-expanded={expanded === i}
              className="gf-row"
              style={{ width: '100%', textAlign: 'left', cursor: 'pointer', background: 'none', color: 'inherit' }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="gf-row-sub">{STAGE_LABELS[m.stage]}{markers(m).length > 0 && ` · ${markers(m).join(' · ')}`}</p>
                <p style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.opponent}</p>
              </div>
              <span className={`gf-score ${resultClass(m)}`}>{m.yourGoals}–{m.opponentGoals}</span>
            </button>
            <AnimatePresence>
              {expanded === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  style={{ overflow: 'hidden' }}
                >
                  <div className="match-goals">
                    {m.goals.length === 0 ? (
                      <p><span>No goals scored</span></p>
                    ) : (
                      m.goals.map((g, gi) => (
                        <p key={gi}>
                          ⚽ {playerNames[g.scorerId] ?? 'Unknown'}
                          {g.assistId && <span> (assist {playerNames[g.assistId] ?? 'Unknown'})</span>}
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
