import type { FormationDefinition } from '@/types/game'

// x = % from left (0=left touchline, 100=right touchline, 50=centre)
// y = % from top (0=attacking end, 100=own goal)
// Goalkeeper sits at y=88, strikers at y=12
// Declaration order drives family order in the picker.

export const FORMATIONS: FormationDefinition[] = [
  // ── 4-3-3 family ──────────────────────────────────────────────────────────
  {
    name: '4-3-3 Flat', family: '4-3-3', variant: 'Flat', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cm1', position: 'CM',  x: 70, y: 50 },
      { id: 'cm2', position: 'CM',  x: 50, y: 48 },
      { id: 'cm3', position: 'CM',  x: 30, y: 50 },
      { id: 'rw',  position: 'RW',  x: 80, y: 25 },
      { id: 'st',  position: 'ST',  x: 50, y: 18 },
      { id: 'lw',  position: 'LW',  x: 20, y: 25 },
    ],
  },
  {
    name: '4-3-3 Holding', family: '4-3-3', variant: 'Holding', isDefault: false,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cdm', position: 'CDM', x: 50, y: 58 },
      { id: 'cm1', position: 'CM',  x: 66, y: 46 },
      { id: 'cm2', position: 'CM',  x: 34, y: 46 },
      { id: 'rw',  position: 'RW',  x: 80, y: 25 },
      { id: 'st',  position: 'ST',  x: 50, y: 18 },
      { id: 'lw',  position: 'LW',  x: 20, y: 25 },
    ],
  },
  {
    name: '4-3-3 Attack', family: '4-3-3', variant: 'Attack', isDefault: false,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cm1', position: 'CM',  x: 66, y: 52 },
      { id: 'cm2', position: 'CM',  x: 34, y: 52 },
      { id: 'cam', position: 'CAM', x: 50, y: 36 },
      { id: 'rw',  position: 'RW',  x: 80, y: 25 },
      { id: 'st',  position: 'ST',  x: 50, y: 18 },
      { id: 'lw',  position: 'LW',  x: 20, y: 25 },
    ],
  },

  // ── 4-2-3-1 family ────────────────────────────────────────────────────────
  {
    name: '4-2-3-1 Wide', family: '4-2-3-1', variant: 'Wide', isDefault: true,
    slots: [
      { id: 'gk',   position: 'GK',  x: 50, y: 88 },
      { id: 'rb',   position: 'RB',  x: 78, y: 70 },
      { id: 'cb1',  position: 'CB',  x: 60, y: 72 },
      { id: 'cb2',  position: 'CB',  x: 40, y: 72 },
      { id: 'lb',   position: 'LB',  x: 22, y: 70 },
      { id: 'cdm1', position: 'CDM', x: 60, y: 55 },
      { id: 'cdm2', position: 'CDM', x: 40, y: 55 },
      { id: 'rm',   position: 'RM',  x: 78, y: 35 },
      { id: 'cam',  position: 'CAM', x: 50, y: 33 },
      { id: 'lm',   position: 'LM',  x: 22, y: 35 },
      { id: 'st',   position: 'ST',  x: 50, y: 16 },
    ],
  },
  {
    name: '4-2-3-1 Narrow', family: '4-2-3-1', variant: 'Narrow', isDefault: false,
    slots: [
      { id: 'gk',   position: 'GK',  x: 50, y: 88 },
      { id: 'rb',   position: 'RB',  x: 78, y: 70 },
      { id: 'cb1',  position: 'CB',  x: 60, y: 72 },
      { id: 'cb2',  position: 'CB',  x: 40, y: 72 },
      { id: 'lb',   position: 'LB',  x: 22, y: 70 },
      { id: 'cdm1', position: 'CDM', x: 60, y: 55 },
      { id: 'cdm2', position: 'CDM', x: 40, y: 55 },
      { id: 'cam1', position: 'CAM', x: 68, y: 33 },
      { id: 'cam2', position: 'CAM', x: 50, y: 31 },
      { id: 'cam3', position: 'CAM', x: 32, y: 33 },
      { id: 'st',   position: 'ST',  x: 50, y: 14 },
    ],
  },
  {
    name: '4-2-3-1 Wingers', family: '4-2-3-1', variant: 'Wingers', isDefault: false,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cm1', position: 'CM',  x: 60, y: 52 },
      { id: 'cm2', position: 'CM',  x: 40, y: 52 },
      { id: 'rw',  position: 'RW',  x: 80, y: 30 },
      { id: 'cam', position: 'CAM', x: 50, y: 33 },
      { id: 'lw',  position: 'LW',  x: 20, y: 30 },
      { id: 'st',  position: 'ST',  x: 50, y: 14 },
    ],
  },

  // ── 4-1-2-1-2 family ──────────────────────────────────────────────────────
  {
    name: '4-1-2-1-2 Narrow', family: '4-1-2-1-2', variant: 'Narrow', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cdm', position: 'CDM', x: 50, y: 56 },
      { id: 'cm1', position: 'CM',  x: 68, y: 44 },
      { id: 'cm2', position: 'CM',  x: 32, y: 44 },
      { id: 'cam', position: 'CAM', x: 50, y: 33 },
      { id: 'st1', position: 'ST',  x: 62, y: 16 },
      { id: 'st2', position: 'ST',  x: 38, y: 16 },
    ],
  },
  {
    name: '4-1-2-1-2 Wide', family: '4-1-2-1-2', variant: 'Wide', isDefault: false,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'cdm', position: 'CDM', x: 50, y: 56 },
      { id: 'rm',  position: 'RM',  x: 80, y: 46 },
      { id: 'lm',  position: 'LM',  x: 20, y: 46 },
      { id: 'cam', position: 'CAM', x: 50, y: 33 },
      { id: 'st1', position: 'ST',  x: 62, y: 16 },
      { id: 'st2', position: 'ST',  x: 38, y: 16 },
    ],
  },

  // ── 3-4-3 (single variant) ────────────────────────────────────────────────
  {
    name: '3-4-3', family: '3-4-3', variant: 'Classic', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'cb1', position: 'CB',  x: 65, y: 72 },
      { id: 'cb2', position: 'CB',  x: 50, y: 74 },
      { id: 'cb3', position: 'CB',  x: 35, y: 72 },
      { id: 'rwb', position: 'RWB', x: 80, y: 50 },
      { id: 'cm1', position: 'CM',  x: 60, y: 50 },
      { id: 'cm2', position: 'CM',  x: 40, y: 50 },
      { id: 'lwb', position: 'LWB', x: 20, y: 50 },
      { id: 'rw',  position: 'RW',  x: 76, y: 22 },
      { id: 'st',  position: 'ST',  x: 50, y: 16 },
      { id: 'lw',  position: 'LW',  x: 24, y: 22 },
    ],
  },

  // ── 3-5-2 (single variant) ────────────────────────────────────────────────
  {
    name: '3-5-2', family: '3-5-2', variant: 'Classic', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'cb1', position: 'CB',  x: 65, y: 72 },
      { id: 'cb2', position: 'CB',  x: 50, y: 74 },
      { id: 'cb3', position: 'CB',  x: 35, y: 72 },
      { id: 'rwb', position: 'RWB', x: 82, y: 50 },
      { id: 'cm1', position: 'CM',  x: 65, y: 50 },
      { id: 'cm2', position: 'CM',  x: 50, y: 50 },
      { id: 'cm3', position: 'CM',  x: 35, y: 50 },
      { id: 'lwb', position: 'LWB', x: 18, y: 50 },
      { id: 'st1', position: 'ST',  x: 62, y: 18 },
      { id: 'st2', position: 'ST',  x: 38, y: 18 },
    ],
  },

  // ── 4-5-1 (single variant) ────────────────────────────────────────────────
  {
    name: '4-5-1', family: '4-5-1', variant: 'Classic', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'rm',  position: 'RM',  x: 82, y: 47 },
      { id: 'cm1', position: 'CM',  x: 65, y: 48 },
      { id: 'cm2', position: 'CM',  x: 50, y: 48 },
      { id: 'cm3', position: 'CM',  x: 35, y: 48 },
      { id: 'lm',  position: 'LM',  x: 18, y: 47 },
      { id: 'st',  position: 'ST',  x: 50, y: 16 },
    ],
  },

  // ── 4-4-2 family ──────────────────────────────────────────────────────────
  {
    name: '4-4-2 Flat', family: '4-4-2', variant: 'Flat', isDefault: true,
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'rb',  position: 'RB',  x: 78, y: 70 },
      { id: 'cb1', position: 'CB',  x: 60, y: 72 },
      { id: 'cb2', position: 'CB',  x: 40, y: 72 },
      { id: 'lb',  position: 'LB',  x: 22, y: 70 },
      { id: 'rm',  position: 'RM',  x: 80, y: 46 },
      { id: 'cm1', position: 'CM',  x: 60, y: 48 },
      { id: 'cm2', position: 'CM',  x: 40, y: 48 },
      { id: 'lm',  position: 'LM',  x: 20, y: 46 },
      { id: 'st1', position: 'ST',  x: 62, y: 18 },
      { id: 'st2', position: 'ST',  x: 38, y: 18 },
    ],
  },
]

export const getFormation = (name: string): FormationDefinition | undefined =>
  FORMATIONS.find((f) => f.name === name)

// ── Family grouping (derived; declaration order preserved) ──────────────────

export type FormationFamily = {
  family: string
  variants: FormationDefinition[]
  default: FormationDefinition
}

export const FORMATION_FAMILIES: FormationFamily[] = (() => {
  const order: string[] = []
  const byFamily = new Map<string, FormationDefinition[]>()
  for (const f of FORMATIONS) {
    if (!byFamily.has(f.family)) {
      byFamily.set(f.family, [])
      order.push(f.family)
    }
    byFamily.get(f.family)!.push(f)
  }
  return order.map((family) => {
    const variants = byFamily.get(family)!
    return { family, variants, default: variants.find((v) => v.isDefault) ?? variants[0] }
  })
})()
