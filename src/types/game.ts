// ─── Data types (matches players.json shape) ───────────────────────────────

export type RatingSource = 'fifaindex' | 'fm_db' | 'estimated'

export type Position =
  | 'GK'
  | 'CB' | 'LB' | 'RB'
  | 'LWB' | 'RWB'          // slot-only wingbacks — no player carries these
  | 'CDM' | 'CM' | 'CAM' | 'LM' | 'RM'
  | 'LW' | 'RW' | 'ST'

export type Player = {
  id: string
  name: string
  nationality: string
  position: Position
  rating: number
  cl_appearances: number
  rating_source: RatingSource
  // Season facts from Transfermarkt (group stage onward). Absent = unknown.
  squad_number?: number
  cl_goals?: number
  cl_assists?: number
}

export type ClubSeason = {
  club: string
  country: string
  season: string
  players: Player[]
}

// ─── Formation types ────────────────────────────────────────────────────────

export type FormationName =
  | '4-3-3 Flat' | '4-3-3 Holding' | '4-3-3 Attack'
  | '4-2-3-1 Wide' | '4-2-3-1 Narrow' | '4-2-3-1 Wingers'
  | '4-1-2-1-2 Narrow' | '4-1-2-1-2 Wide'
  | '4-4-2 Flat'
  | '3-4-3'
  | '3-5-2'
  | '4-5-1'

// A slot is one position on the pitch that needs to be filled by drafting
export type PositionSlot = {
  id: string           // unique, e.g. "cb1", "cb2", "st"
  position: Position   // the position type required
  x: number           // % from left (0–100) for pitch rendering
  y: number           // % from top (0–100) for pitch rendering
}

export type FormationDefinition = {
  name: FormationName        // unique full display name, e.g. '4-2-3-1 Narrow'
  family: string             // e.g. '4-2-3-1'
  variant: string            // e.g. 'Narrow'; single-variant families use 'Classic'
  isDefault: boolean         // exactly one default per family (the classic look)
  slots: PositionSlot[]
}

// ─── Game state types ───────────────────────────────────────────────────────

export type DraftSlot = {
  slotId: string
  position: Position
  player: Player | null
  clubSeason: ClubSeason | null   // which club-season this player came from
}

export type GamePhase =
  | 'formation'    // picking a formation
  | 'drafting'     // spinning + picking players
  | 'reordering'   // swapping positions before simulating
  | 'simulating'   // running the 13 games
  | 'results'      // showing the final outcome

export type Difficulty = 'easy' | 'normal' | 'hard'

export type MatchStage =
  | 'group_1' | 'group_2' | 'group_3'
  | 'group_4' | 'group_5' | 'group_6'
  | 'r16_leg1' | 'r16_leg2'
  | 'qf_leg1' | 'qf_leg2'
  | 'sf_leg1' | 'sf_leg2'
  | 'final'

export type MatchResult = {
  stage: MatchStage
  opponent: string            // club name
  opponentRating: number      // average rating 0–99
  yourGoals: number
  opponentGoals: number
  goals: MatchGoal[]          // your goals in order; length === yourGoals
  extraTime: boolean
  penalties: boolean
  penaltyWin: boolean | null  // null if no penalties
  aggregateOut: boolean       // knocked out on aggregate in 2-leg ties
}

// ─── Simulation types ────────────────────────────────────────────────────────

export type TeamStrength = {
  overall: number    // weighted composite
  attack: number     // avg rating of ATT players
  defense: number    // weighted avg of GK + DEF
  midfield: number   // avg rating of MID players
}

export type SimulationOutcome = 'champion' | 'eliminated' | 'group_exit'

export type SimulationResult = {
  teamStrength: TeamStrength
  groupTable: GroupTableRow[]      // final 4-team standings, sorted
  playerStats: PlayerSeasonStats[] // per drafted player, goals desc then assists desc
  matches: MatchResult[]
  outcome: SimulationOutcome
  exitStage?: MatchStage        // which stage they went out at (if eliminated)
  is13and0: boolean             // true only if every match won in 90 min, no ET/pens
  finalRecord: {
    wins: number
    draws: number
    losses: number
    goalsFor: number
    goalsAgainst: number
  }
}

export type MatchGoal = {
  scorerId: string            // drafted player id
  assistId: string | null     // null = unassisted; never equals scorerId
}

export type GroupTableRow = {
  team: string          // display name; yours is 'Your XI'
  rating: number        // opponent rating; your team OVR for your row
  isYou: boolean
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  goalDifference: number
  points: number
}

export type PlayerSeasonStats = {
  playerId: string
  name: string
  goals: number
  assists: number
}
