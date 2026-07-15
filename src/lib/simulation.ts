import type {
  DraftSlot,
  ClubSeason,
  MatchResult,
  MatchStage,
  TeamStrength,
  SimulationResult,
  Player,
} from '@/types/game'
import { POSITION_GROUPS } from '@/lib/positionUtils'
import playersData from '../../data/players.json'

const ALL_CLUB_SEASONS = playersData as ClubSeason[]

// ─── Team strength ───────────────────────────────────────────────────────────

export function calculateTeamStrength(draftSlots: DraftSlot[]): TeamStrength {
  const filled = draftSlots.filter((s) => s.player !== null)

  // Bucket by the SLOT a player occupies, not his natural position —
  // eligibility allows cross-group placements (e.g. a CM playing LW).
  const bySlotGroup = (group: 'GK' | 'DEF' | 'MID' | 'ATT') =>
    filled.filter((s) => POSITION_GROUPS[s.position] === group).map((s) => s.player!)

  const gkPlayers  = bySlotGroup('GK')
  const defPlayers = bySlotGroup('DEF')
  const midPlayers = bySlotGroup('MID')
  const attPlayers = bySlotGroup('ATT')

  const avg = (arr: Player[]) =>
    arr.length ? arr.reduce((s, p) => s + p.rating, 0) / arr.length : 0

  const gkRating  = avg(gkPlayers)
  const defRating = avg(defPlayers)
  const midRating = avg(midPlayers)
  const attRating = avg(attPlayers)

  // Defense = GK (weighted 1.3) + outfield defenders (weighted 1.0)
  const defenseRating =
    gkPlayers.length && defPlayers.length
      ? (gkRating * 1.3 + defRating * defPlayers.length) / (1.3 + defPlayers.length)
      : avg([...gkPlayers, ...defPlayers])

  // Attack = straight avg of attacking players
  const attackRating = attRating

  // Midfield modifies both ends — tracked separately, used as modifier
  const midfieldRating = midRating

  // Overall: weighted composite
  const overall = defenseRating * 0.33 + midfieldRating * 0.33 + attackRating * 0.34

  return {
    overall: Math.round(overall * 10) / 10,
    attack: Math.round(attackRating * 10) / 10,
    defense: Math.round(defenseRating * 10) / 10,
    midfield: Math.round(midfieldRating * 10) / 10,
  }
}

// ─── Goal generation ─────────────────────────────────────────────────────────

/**
 * Poisson random variable — generates realistic goal counts.
 * Low lambda → mostly 0s and 1s. Higher lambda → more 2s and 3s.
 */
function poissonGoals(lambda: number): number {
  if (lambda <= 0) return 0
  const L = Math.exp(-Math.min(lambda, 10)) // cap to avoid infinite loops
  let k = 0
  let p = 1
  do {
    k++
    p *= Math.random()
  } while (p > L)
  return Math.max(0, k - 1)
}

/**
 * Expected goals from an attack rating vs opponent defense rating.
 * Base is ~1.3 xG. Each 10-point rating advantage adds ~0.25 xG.
 */
function xG(attackRating: number, oppDefenseRating: number): number {
  const diff = (attackRating - oppDefenseRating) / 100
  return Math.max(0.2, 1.3 + diff * 2.5)
}

// ─── Opponent generation ─────────────────────────────────────────────────────

type StageKey = 'group' | 'r16' | 'qf' | 'sf' | 'final'

const STAGE_RANGES: Record<StageKey, { min: number; max: number }> = {
  group: { min: 70, max: 87 },
  r16:   { min: 78, max: 90 },
  qf:    { min: 82, max: 92 },
  sf:    { min: 86, max: 94 },
  final: { min: 89, max: 97 },
}

type Opponent = { name: string; rating: number; attack: number; defense: number }

function generateOpponent(stage: StageKey, exclude: string[] = []): Opponent {
  const { min, max } = STAGE_RANGES[stage]
  const rating = min + Math.random() * (max - min)

  // Pick a random real club-season for the name (excluding already-seen ones)
  const pool = ALL_CLUB_SEASONS.filter(
    (cs) => !exclude.includes(`${cs.club} · ${cs.season}`)
  )
  const cs = pool[Math.floor(Math.random() * pool.length)]
  const name = `${cs?.club ?? 'Unknown'} · ${cs?.season ?? ''}`

  // Opponents have slight attack/defense variation around their rating
  const variance = (Math.random() - 0.5) * 6
  return {
    name,
    rating: Math.round(rating),
    attack: Math.round(rating + variance),
    defense: Math.round(rating - variance),
  }
}

// ─── Single match ─────────────────────────────────────────────────────────────

/**
 * homeAdvantage: +1 = home, -1 = away, 0 = neutral
 * Home gives +4 to attack rating, +3 to defense rating.
 */
function simulateMatch(
  myStrength: TeamStrength,
  opp: Opponent,
  homeAdvantage: number,
): { myGoals: number; oppGoals: number } {
  const myAttack  = myStrength.attack  + homeAdvantage * 4
  const myDefense = myStrength.defense + homeAdvantage * 3
  // Midfield adds a small bonus to both ends
  const midBonus  = (myStrength.midfield - 80) / 100

  const myXG  = xG(myAttack  + midBonus * 5, opp.defense)
  const oppXG = xG(opp.attack, myDefense - midBonus * 3)

  return {
    myGoals:  poissonGoals(myXG),
    oppGoals: poissonGoals(oppXG),
  }
}

// ─── Penalty shootout ────────────────────────────────────────────────────────

function simulatePenalties(myStrength: TeamStrength, opp: Opponent): boolean {
  // Slight bias toward the stronger team's defense (goalkeepers save more)
  const winProb = 0.5 + (myStrength.defense - opp.defense) / 400
  return Math.random() < Math.max(0.3, Math.min(0.7, winProb))
}

// ─── Full simulation ─────────────────────────────────────────────────────────

export function runSimulation(draftSlots: DraftSlot[]): SimulationResult {
  const strength = calculateTeamStrength(draftSlots)
  const matches: MatchResult[] = []
  const usedOpponents: string[] = []
  let eliminated = false
  let exitStage: MatchStage | undefined

  // ── Group stage (6 games, 3 opponents × home + away) ──────────────────────

  const groupOpponents: Opponent[] = []
  for (let i = 0; i < 3; i++) {
    const opp = generateOpponent('group', usedOpponents)
    groupOpponents.push(opp)
    usedOpponents.push(opp.name)
  }

  const groupSchedule: { opp: Opponent; home: boolean; stage: MatchStage }[] = [
    { opp: groupOpponents[0], home: false, stage: 'group_1' },
    { opp: groupOpponents[1], home: true,  stage: 'group_2' },
    { opp: groupOpponents[2], home: false, stage: 'group_3' },
    { opp: groupOpponents[0], home: true,  stage: 'group_4' },
    { opp: groupOpponents[1], home: false, stage: 'group_5' },
    { opp: groupOpponents[2], home: true,  stage: 'group_6' },
  ]

  let groupPoints = 0
  for (const { opp, home, stage } of groupSchedule) {
    const result = simulateMatch(strength, opp, home ? 1 : -1)
    if (result.myGoals > result.oppGoals)  groupPoints += 3
    if (result.myGoals === result.oppGoals) groupPoints += 1

    matches.push({
      stage,
      opponent: opp.name,
      opponentRating: opp.rating,
      yourGoals: result.myGoals,
      opponentGoals: result.oppGoals,
      extraTime: false,
      penalties: false,
      penaltyWin: null,
      aggregateOut: false,
    })
  }

  // Fail to qualify if fewer than 4 points (bottom of group)
  if (groupPoints < 4) {
    eliminated = true
    exitStage = 'group_6'
  }

  // ── Knockout stages ───────────────────────────────────────────────────────

  const knockoutStages: { leg1: MatchStage; leg2: MatchStage; key: StageKey }[] = [
    { leg1: 'r16_leg1', leg2: 'r16_leg2', key: 'r16' },
    { leg1: 'qf_leg1',  leg2: 'qf_leg2',  key: 'qf'  },
    { leg1: 'sf_leg1',  leg2: 'sf_leg2',  key: 'sf'  },
  ]

  if (!eliminated) {
    for (const { leg1, leg2, key } of knockoutStages) {
      const opp = generateOpponent(key, usedOpponents)
      usedOpponents.push(opp.name)

      // Leg 1 — away
      const l1 = simulateMatch(strength, opp, -1)
      matches.push({
        stage: leg1,
        opponent: opp.name,
        opponentRating: opp.rating,
        yourGoals: l1.myGoals,
        opponentGoals: l1.oppGoals,
        extraTime: false,
        penalties: false,
        penaltyWin: null,
        aggregateOut: false,
      })

      // Leg 2 — home
      const l2 = simulateMatch(strength, opp, 1)
      const aggMe  = l1.myGoals + l2.myGoals
      const aggOpp = l1.oppGoals + l2.oppGoals

      let extraTime = false
      let penalties = false
      let penaltyWin: boolean | null = null
      let aggregateOut = false

      if (aggMe < aggOpp) {
        // Lost on aggregate
        aggregateOut = true
        eliminated = true
        exitStage = leg2
      } else if (aggMe === aggOpp) {
        // Level on aggregate → ET → penalties
        extraTime = true
        penalties = true
        penaltyWin = simulatePenalties(strength, opp)
        if (!penaltyWin) {
          eliminated = true
          exitStage = leg2
        }
      }

      matches.push({
        stage: leg2,
        opponent: opp.name,
        opponentRating: opp.rating,
        yourGoals: l2.myGoals,
        opponentGoals: l2.oppGoals,
        extraTime,
        penalties,
        penaltyWin,
        aggregateOut,
      })

      if (eliminated) break
    }
  }

  // ── Final ─────────────────────────────────────────────────────────────────

  if (!eliminated) {
    const opp = generateOpponent('final', usedOpponents)
    const f = simulateMatch(strength, opp, 0) // neutral venue

    let extraTime = false
    let penalties = false
    let penaltyWin: boolean | null = null

    if (f.myGoals < f.oppGoals) {
      eliminated = true
      exitStage = 'final'
    } else if (f.myGoals === f.oppGoals) {
      extraTime = true
      penalties = true
      penaltyWin = simulatePenalties(strength, opp)
      if (!penaltyWin) {
        eliminated = true
        exitStage = 'final'
      }
    }

    matches.push({
      stage: 'final',
      opponent: opp.name,
      opponentRating: opp.rating,
      yourGoals: f.myGoals,
      opponentGoals: f.oppGoals,
      extraTime,
      penalties,
      penaltyWin,
      aggregateOut: false,
    })
  }

  // ── Record calculation ────────────────────────────────────────────────────

  let wins = 0, draws = 0, losses = 0
  for (const m of matches) {
    if (m.aggregateOut) { losses++; continue }
    if (m.penalties) {
      if (m.penaltyWin) wins++; else losses++
      continue
    }
    if (m.yourGoals > m.opponentGoals)  wins++
    else if (m.yourGoals === m.opponentGoals) draws++
    else losses++
  }

  // Perfect 13-0: every single match won in 90 minutes (no draws, no ET, no pens)
  const is13and0 =
    matches.length === 13 &&
    matches.every(
      (m) =>
        m.yourGoals > m.opponentGoals &&
        !m.extraTime &&
        !m.penalties &&
        !m.aggregateOut,
    )

  const outcome: SimulationResult['outcome'] =
    !eliminated
      ? 'champion'
      : exitStage?.startsWith('group')
      ? 'group_exit'
      : 'eliminated'

  return {
    teamStrength: strength,
    matches,
    outcome,
    exitStage,
    is13and0,
    finalRecord: {
      wins,
      draws,
      losses,
      goalsFor:     matches.reduce((s, m) => s + m.yourGoals, 0),
      goalsAgainst: matches.reduce((s, m) => s + m.opponentGoals, 0),
    },
  }
}
