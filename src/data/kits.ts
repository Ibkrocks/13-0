import type { Position } from '@/types/game'

/** A plain drawn shirt. No crests or sponsors. */
export type Kit = {
  body: string
  outline: string
  collar: string
  number: string
  stripes?: string // vertical stripes over the body
  sleeves?: string // sleeve colour if different from the body
  band?: string // one wide central vertical band (Ajax)
}

const k = (body: string, collar: string, number: string, extra: Partial<Kit> = {}): Kit => ({
  body, outline: '#1a1a1a', collar, number, ...extra,
})

// Home kits, roughly 2009–2014.
export const CLUB_KITS: Record<string, { outfield: Kit; gk: Kit }> = {
  'Real Madrid': {
    outfield: { body: '#fbfbf7', outline: '#3a3a3a', collar: '#1d1d1d', number: '#262626' },
    gk: k('#2b2b2b', '#ffffff', '#ffffff'),
  },
  Barcelona: {
    outfield: k('#a50044', '#004d98', '#f6d000', { stripes: '#004d98' }),
    gk: k('#f2c500', '#111111', '#111111'),
  },
  'Manchester United': {
    outfield: k('#d81f26', '#ffffff', '#ffffff'),
    gk: k('#2e7d32', '#111111', '#ffffff'),
  },
  'Bayern Munich': {
    outfield: k('#dc052d', '#ffffff', '#ffffff'),
    gk: k('#1f2a44', '#ffffff', '#ffffff'),
  },
  Chelsea: {
    outfield: k('#034694', '#ffffff', '#ffffff'),
    gk: k('#f4c400', '#111111', '#111111'),
  },
  'Inter Milan': {
    outfield: k('#101010', '#0b5cb5', '#ffffff', { stripes: '#0b5cb5' }),
    gk: k('#7cbf3a', '#111111', '#111111'),
  },
  Arsenal: {
    outfield: k('#db0007', '#ffffff', '#ffffff', { sleeves: '#ffffff' }),
    gk: k('#f0c419', '#111111', '#111111'),
  },
  'AC Milan': {
    outfield: k('#d0021b', '#111111', '#ffffff', { stripes: '#111111' }),
    gk: k('#9aa1a8', '#111111', '#111111'),
  },
  Juventus: {
    outfield: k('#ffffff', '#111111', '#111111', { stripes: '#111111', outline: '#3a3a3a' }),
    gk: k('#f28c1e', '#111111', '#111111'),
  },
  Ajax: {
    outfield: k('#ffffff', '#c8102e', '#111111', { band: '#c8102e', outline: '#3a3a3a' }),
    gk: k('#1e88e5', '#111111', '#ffffff'),
  },
}

const FALLBACK = { outfield: k('#e0e0e0', '#333333', '#222222'), gk: k('#4caf50', '#111111', '#111111') }

export function kitFor(club: string, position: Position): Kit {
  const kits = CLUB_KITS[club] ?? FALLBACK
  return position === 'GK' ? kits.gk : kits.outfield
}
