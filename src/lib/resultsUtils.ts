import type { MatchResult, MatchStage } from '@/types/game'

export const STAGE_LABELS: Record<MatchStage, string> = {
  group_1: 'Group · Matchday 1',
  group_2: 'Group · Matchday 2',
  group_3: 'Group · Matchday 3',
  group_4: 'Group · Matchday 4',
  group_5: 'Group · Matchday 5',
  group_6: 'Group · Matchday 6',
  r16_leg1: 'Round of 16 · 1st Leg',
  r16_leg2: 'Round of 16 · 2nd Leg',
  qf_leg1: 'Quarter-Final · 1st Leg',
  qf_leg2: 'Quarter-Final · 2nd Leg',
  sf_leg1: 'Semi-Final · 1st Leg',
  sf_leg2: 'Semi-Final · 2nd Leg',
  final: 'Final',
}

export function exitLabel(stage: MatchStage): string {
  if (stage.startsWith('group')) return 'at the Group Stage'
  if (stage.startsWith('r16')) return 'in the Round of 16'
  if (stage.startsWith('qf')) return 'in the Quarter-Finals'
  if (stage.startsWith('sf')) return 'in the Semi-Finals'
  return 'in the Final'
}

export type KnockoutRound = 'R16' | 'QF' | 'SF' | 'Final'

export type KnockoutTie = {
  round: KnockoutRound
  opponent: string
  opponentRating: number
  matches: MatchResult[]       // both legs, or the single final
  aggMe: number
  aggOpp: number
  decidedBy: '90min' | 'aggregate' | 'pens'
  won: boolean
}

const ROUNDS: { round: KnockoutRound; stages: MatchStage[] }[] = [
  { round: 'R16',   stages: ['r16_leg1', 'r16_leg2'] },
  { round: 'QF',    stages: ['qf_leg1', 'qf_leg2'] },
  { round: 'SF',    stages: ['sf_leg1', 'sf_leg2'] },
  { round: 'Final', stages: ['final'] },
]

/** Groups your knockout MatchResults into per-round ties, in playing order. */
export function buildKnockoutTies(matches: MatchResult[]): KnockoutTie[] {
  const ties: KnockoutTie[] = []
  for (const { round, stages } of ROUNDS) {
    const ms = matches.filter((m) => stages.includes(m.stage))
    if (ms.length === 0) continue
    const aggMe = ms.reduce((s, m) => s + m.yourGoals, 0)
    const aggOpp = ms.reduce((s, m) => s + m.opponentGoals, 0)
    const decider = ms[ms.length - 1]
    const decidedBy = decider.penalties ? 'pens' : round === 'Final' ? '90min' : 'aggregate'
    const won = decider.penalties ? decider.penaltyWin === true : aggMe > aggOpp
    ties.push({
      round,
      opponent: decider.opponent,
      opponentRating: decider.opponentRating,
      matches: ms,
      aggMe,
      aggOpp,
      decidedBy,
      won,
    })
  }
  return ties
}
