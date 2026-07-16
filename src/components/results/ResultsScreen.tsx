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
import MatchList from './MatchList'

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

  return (
    <div
      className="min-h-screen bg-zinc-950 flex flex-col items-center px-4 py-8 gap-6"
      onClick={step.kind === 'summary' ? undefined : skip}
    >
      {step.kind !== 'summary' && (
        <>
          {/* Header during reveal */}
          <div className="flex items-center justify-between w-full max-w-md">
            <h1 className="text-white font-bold text-2xl tracking-tight">13–0</h1>
            <p className="text-zinc-600 text-xs">tap to skip</p>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center w-full gap-4">
            <AnimatePresence mode="wait">
              {step.kind === 'group' && (
                <motion.div
                  key="group-reveal"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full max-w-md flex flex-col gap-2"
                >
                  <p className="text-zinc-500 text-xs uppercase tracking-widest text-center mb-2">Group Stage</p>
                  {groupMatches.slice(0, revealedGroupRows).map((m: MatchResult) => (
                    <motion.div
                      key={m.stage}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between rounded-lg border border-zinc-800 px-4 py-2"
                    >
                      <div>
                        <p className="text-zinc-600 text-[10px] uppercase">{STAGE_LABELS[m.stage]}</p>
                        <p className="text-white text-sm font-semibold">{m.opponent}</p>
                      </div>
                      <span
                        className={`font-mono font-bold ${
                          m.yourGoals > m.opponentGoals
                            ? 'text-emerald-400'
                            : m.yourGoals < m.opponentGoals
                              ? 'text-rose-400'
                              : 'text-zinc-400'
                        }`}
                      >
                        {m.yourGoals}–{m.opponentGoals}
                      </span>
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {(step.kind === 'table' || step.kind === 'through') && (
                <motion.div
                  key="table-reveal"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="w-full flex flex-col items-center gap-4"
                >
                  <p className="text-zinc-500 text-xs uppercase tracking-widest">Final Standings</p>
                  <GroupTable table={simulationResult.groupTable} />
                  {step.kind === 'through' && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-emerald-400 text-sm font-semibold tracking-wide"
                    >
                      Through to the knockouts →
                    </motion.p>
                  )}
                </motion.div>
              )}

              {step.kind === 'tie' && (
                <motion.div
                  key="bracket-reveal"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="w-full flex flex-col items-center gap-4"
                >
                  <p className="text-zinc-500 text-xs uppercase tracking-widest">The Knockouts</p>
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
        </>
      )}

      {step.kind === 'summary' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="w-full flex flex-col items-center gap-6"
        >
          <VerdictSplash result={simulationResult} condensed />

          {/* Record strip */}
          <div className="flex items-center gap-5 text-sm">
            <span className="text-white font-bold">
              {simulationResult.finalRecord.wins}W-{simulationResult.finalRecord.draws}D-{simulationResult.finalRecord.losses}L
            </span>
            <span className="text-zinc-500">
              GF {simulationResult.finalRecord.goalsFor} · GA {simulationResult.finalRecord.goalsAgainst}
            </span>
            <span className="text-zinc-500">OVR {simulationResult.teamStrength.overall}</span>
          </div>

          <GoldenBoot stats={simulationResult.playerStats} />
          <XIRecap
            draftSlots={draftSlots}
            formationName={selectedFormation?.name ?? ''}
            stats={simulationResult.playerStats}
          />
          <div className="w-full max-w-md flex flex-col gap-2">
            <p className="text-zinc-600 text-xs uppercase tracking-widest">Group Stage</p>
            <GroupTable table={simulationResult.groupTable} />
          </div>
          {ties.length > 0 && (
            <div className="w-full max-w-md flex flex-col gap-2">
              <p className="text-zinc-600 text-xs uppercase tracking-widest">Knockout Run</p>
              <KnockoutBracket ties={ties} revealedCount={ties.length} />
            </div>
          )}
          <MatchList matches={simulationResult.matches} playerNames={playerNames} />

          <button
            onClick={resetGame}
            className="w-full max-w-md py-4 rounded-2xl bg-white text-zinc-950 font-bold text-lg tracking-wide hover:bg-zinc-100 active:scale-95 transition-all cursor-pointer"
          >
            Play Again
          </button>
        </motion.div>
      )}
    </div>
  )
}
