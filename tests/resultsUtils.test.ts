import { describe, it, expect } from 'vitest'
import { buildKnockoutTies, exitLabel, STAGE_LABELS } from '@/lib/resultsUtils'
import type { MatchResult, MatchStage } from '@/types/game'

function mkMatch(stage: MatchStage, yourGoals: number, opponentGoals: number, extra?: Partial<MatchResult>): MatchResult {
  return {
    stage, opponent: 'Test FC · 2010-11', opponentRating: 85,
    yourGoals, opponentGoals, goals: [],
    extraTime: false, penalties: false, penaltyWin: null, aggregateOut: false,
    ...extra,
  }
}

const groupMatches: MatchResult[] = (['group_1','group_2','group_3','group_4','group_5','group_6'] as MatchStage[])
  .map((s) => mkMatch(s, 2, 0))

describe('buildKnockoutTies', () => {
  it('returns [] for a group-stage exit', () => {
    expect(buildKnockoutTies(groupMatches)).toEqual([])
  })

  it('aggregates two-legged ties and flags aggregate wins', () => {
    const ties = buildKnockoutTies([
      ...groupMatches,
      mkMatch('r16_leg1', 1, 2),
      mkMatch('r16_leg2', 3, 0),
    ])
    expect(ties).toHaveLength(1)
    expect(ties[0]).toMatchObject({ round: 'R16', aggMe: 4, aggOpp: 2, decidedBy: 'aggregate', won: true })
    expect(ties[0].matches).toHaveLength(2)
  })

  it('flags penalty outcomes from the deciding leg', () => {
    const lost = buildKnockoutTies([
      ...groupMatches,
      mkMatch('qf_leg1', 1, 1),
      mkMatch('qf_leg2', 1, 1, { extraTime: true, penalties: true, penaltyWin: false }),
      // (buildKnockoutTies only sees stages that exist; feed QF without R16 to prove it filters by stage, not order)
    ])
    expect(lost).toHaveLength(1)
    expect(lost[0]).toMatchObject({ round: 'QF', decidedBy: 'pens', won: false })
  })

  it('treats the final as a one-match tie decided in 90 minutes', () => {
    const ties = buildKnockoutTies([mkMatch('final', 2, 1)])
    expect(ties).toHaveLength(1)
    expect(ties[0]).toMatchObject({ round: 'Final', aggMe: 2, aggOpp: 1, decidedBy: '90min', won: true })
  })

  it('flags aggregate losses', () => {
    const ties = buildKnockoutTies([
      ...groupMatches,
      mkMatch('r16_leg1', 0, 2),
      mkMatch('r16_leg2', 1, 0, { aggregateOut: true }),
    ])
    expect(ties).toHaveLength(1)
    expect(ties[0]).toMatchObject({ round: 'R16', aggMe: 1, aggOpp: 2, decidedBy: 'aggregate', won: false })
  })

  it('flags penalty wins from the deciding leg', () => {
    const ties = buildKnockoutTies([
      mkMatch('sf_leg1', 1, 1),
      mkMatch('sf_leg2', 2, 2, { extraTime: true, penalties: true, penaltyWin: true }),
    ])
    expect(ties).toHaveLength(1)
    expect(ties[0]).toMatchObject({ round: 'SF', aggMe: 3, aggOpp: 3, decidedBy: 'pens', won: true })
  })
})

describe('labels', () => {
  it('exitLabel names every exit stage', () => {
    expect(exitLabel('group_6')).toBe('at the Group Stage')
    expect(exitLabel('r16_leg2')).toBe('in the Round of 16')
    expect(exitLabel('qf_leg2')).toBe('in the Quarter-Finals')
    expect(exitLabel('sf_leg2')).toBe('in the Semi-Finals')
    expect(exitLabel('final')).toBe('in the Final')
  })

  it('STAGE_LABELS covers matchdays and legs', () => {
    expect(STAGE_LABELS.group_3).toBe('Group · Matchday 3')
    expect(STAGE_LABELS.r16_leg1).toBe('Round of 16 · 1st Leg')
    expect(STAGE_LABELS.sf_leg2).toBe('Semi-Final · 2nd Leg')
    expect(STAGE_LABELS.final).toBe('Final')
  })
})
