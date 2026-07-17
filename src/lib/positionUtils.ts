import type { Position } from '@/types/game'

export const POSITION_LABELS: Record<Position, string> = {
  GK: 'Goalkeeper',
  CB: 'Centre Back',
  LB: 'Left Back',
  RB: 'Right Back',
  LWB: 'Left Wing-Back',
  RWB: 'Right Wing-Back',
  CDM: 'Defensive Midfielder',
  CM: 'Central Midfielder',
  CAM: 'Attacking Midfielder',
  LM: 'Left Midfielder',
  RM: 'Right Midfielder',
  LW: 'Left Winger',
  RW: 'Right Winger',
  ST: 'Striker',
}

export const POSITION_GROUPS: Record<Position, 'GK' | 'DEF' | 'MID' | 'ATT'> = {
  GK: 'GK',
  CB: 'DEF', LB: 'DEF', RB: 'DEF', LWB: 'DEF', RWB: 'DEF',
  CDM: 'MID', CM: 'MID', CAM: 'MID', LM: 'MID', RM: 'MID',
  LW: 'ATT', RW: 'ATT', ST: 'ATT',
}

/** Rating badge colour */
export function ratingColor(rating: number): string {
  if (rating >= 90) return 'text-yellow-400 border-yellow-400'
  if (rating >= 80) return 'text-emerald-400 border-emerald-400'
  if (rating >= 70) return 'text-sky-400 border-sky-400'
  return 'text-zinc-400 border-zinc-500'
}

/** Short ordinal for progress display */
export function slotOrdinal(index: number): string {
  const n = index + 1
  if (n === 1) return '1st'
  if (n === 2) return '2nd'
  if (n === 3) return '3rd'
  return `${n}th`
}
