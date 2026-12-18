'use client'
import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'
import { buildKnockoutTies, STAGE_LABELS } from '@/lib/resultsUtils'
import type { MatchResult } from '@/types/game'
import GroupTable from './GroupTable'
import KnockoutBracket from './KnockoutBracket'
import VerdictSplash from './VerdictSplash'
import GoldenBoot from './GoldenBoot'
import XIRecap from './XIRecap'
import MatchList, { resultClass } from './MatchList'
import GameFrame from '@/components/ui/GameFrame'
import HomeButton from '@/components/ui/HomeButton'

type RevealStep =
  | { kind: 'group'; index: number }
  | { kind: 'table' }
  | { kind: 'through' }
  | { kind: 'tie'; index: number }
  | { kind: 'verdict' }
  | { kind: 'summary' }

const STEP_DURATIONS: Record<RevealStep['kind'], number> = {
  group: 650,
  table: 2200,
  through: 1400,
  tie: 1700,
  verdict: 2400,
  summary: 0,
}

export default function ResultsScreen() {
  const { simulationResult, draftSlots, selectedFormation, resetGame } = useGameStore()

  const ties = useMemo(
    () => (simulationResult ? buildKnockoutTies(simulationResult.matches) : []),
    [simulationResult],
  )

  const steps = useMemo<RevealStep[]>(() => {
    if (!simulationResult) return [{ kind: 'summary' }]
    const s: RevealStep[] = []
    for (let i = 0; i < 6; i++) s.push({ kind: 'group', index: i })
    s.push({ kind: 'table' })
    if (simulationResult.outcome !== 'group_exit') {
      s.push({ kind: 'through' })
      for (let i = 0; i < ties.length; i++) s.push({ kind: 'tie', index: i })
    }
    s.push({ kind: 'verdict' })
    s.push({ kind: 'summary' })
    return s
  }, [simulationResult, ties])

  const [stepIdx, setStepIdx] = useState(0)
  const step = steps[stepIdx]

  useEffect(() => {
    if (step.kind === 'summary') return
    const t = setTimeout(
      () => setStepIdx((i) => Math.min(i + 1, steps.length - 1)),
      STEP_DURATIONS[step.kind],
    )
    return () => clearTimeout(t)
  }, [stepIdx, step.kind, steps.length])

  // Guard: landing here without a result (e.g. hot reload) restarts the game
  useEffect(() => {
    if (!simulationResult) resetGame()
  }, [simulationResult, resetGame])
  if (!simulationResult) return null

  const groupMatches = simulationResult.matches.filter((m) => m.stage.startsWith('group'))
  const playerNames = Object.fromEntries(simulationResult.playerStats.map((s) => [s.playerId, s.name]))
  const skip = () => setStepIdx(steps.length - 1)

  const revealedGroupRows =
    step.kind === 'group' ? step.index + 1 : 6

  if (step.kind !== 'summary') {
    return (
      <GameFrame>
        <div className="gf-center" onClick={skip} role="button" tabIndex={0} aria-label="Skip to the summary"
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') skip() }} style={{ cursor: 'pointer' }}>
          <span className="gf-logo gf-reveal-logo">13–0</span>
          <span className="gf-skip">Tap to skip</span>
          <AnimatePresence mode="wait">
            {step.kind === 'group' && (
              <motion.div key="group-reveal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="gf-stage">
                <p className="gf-h" style={{ textAlign: 'center' }}>Group stage</p>
                <div className="gf-box">
                  {groupMatches.slice(0, revealedGroupRows).map((m: MatchResult) => (
                    <motion.div key={m.stage} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} className="gf-row">
                      <div style={{ flex: 1 }}>
                        <p className="gf-row-sub">{STAGE_LABELS[m.stage]}</p>
                        <p style={{ fontWeight: 700 }}>{m.opponent}</p>
                      </div>
                      <span className={`gf-score ${resultClass(m)}`}>{m.yourGoals}–{m.opponentGoals}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {(step.kind === 'table' || step.kind === 'through') && (
              <motion.div key="table-reveal" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="gf-stage">
                <p className="gf-h" style={{ textAlign: 'center' }}>Final standings</p>
                <GroupTable table={simulationResult.groupTable} />
                {step.kind === 'through' && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="gf-through">Through to the knockouts</motion.p>
                )}
              </motion.div>
            )}

            {step.kind === 'tie' && (
              <motion.div key="bracket-reveal" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="gf-stage">
                <p className="gf-h" style={{ textAlign: 'center' }}>The knockouts</p>
                <KnockoutBracket ties={ties} revealedCount={step.index + 1} />
              </motion.div>
            )}

            {step.kind === 'verdict' && (
              <motion.div key="verdict-reveal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <VerdictSplash result={simulationResult} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </GameFrame>
    )
  }

  const { finalRecord } = simulationResult
  return (
    <GameFrame className="gf-split">
      <header className="gf-bar">
        <HomeButton confirm={false} />
        <span><b>{finalRecord.wins}</b>W · <b>{finalRecord.draws}</b>D · <b>{finalRecord.losses}</b>L</span>
        <span className="gf-dim">GF {finalRecord.goalsFor} · GA {finalRecord.goalsAgainst} · OVR {simulationResult.teamStrength.overall}</span>
      </header>

      <div className="gf-left">
        {selectedFormation && (
          <XIRecap draftSlots={draftSlots} formation={selectedFormation} stats={simulationResult.playerStats} />
        )}
      </div>

      <section className="gf-panel" aria-label="Season summary">
        <div className="gf-panel-scroll gf-body">
          <VerdictSplash result={simulationResult} condensed />
          <GoldenBoot stats={simulationResult.playerStats} draftSlots={draftSlots} />
          <div>
            <p className="gf-h">Group stage</p>
            <GroupTable table={simulationResult.groupTable} />
          </div>
          {ties.length > 0 && (
            <div>
              <p className="gf-h">Knockout run</p>
              <KnockoutBracket ties={ties} revealedCount={ties.length} />
            </div>
          )}
          <MatchList matches={simulationResult.matches} playerNames={playerNames} />
        </div>
        <div className="gf-foot">
          <button type="button" className="gf-go gf-cta" onClick={resetGame}>Play again</button>
        </div>
      </section>
    </GameFrame>
  )
}
