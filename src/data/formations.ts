import type { FormationDefinition } from '@/types/game'

// x = % from left (0=left touchline, 100=right touchline, 50=centre)
// y = % from top (0=attacking end, 100=own goal)
// Goalkeeper sits at y=88, strikers at y=12

export const FORMATIONS: FormationDefinition[] = [
  {
    name: '4-3-3',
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
    name: '4-2-3-1',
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
    name: '4-1-2-1-2',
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
    name: '3-4-3',
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'cb1', position: 'CB',  x: 65, y: 72 },
      { id: 'cb2', position: 'CB',  x: 50, y: 74 },
      { id: 'cb3', position: 'CB',  x: 35, y: 72 },
      { id: 'rm',  position: 'RM',  x: 80, y: 50 },
      { id: 'cm1', position: 'CM',  x: 60, y: 50 },
      { id: 'cm2', position: 'CM',  x: 40, y: 50 },
      { id: 'lm',  position: 'LM',  x: 20, y: 50 },
      { id: 'rw',  position: 'RW',  x: 76, y: 22 },
      { id: 'st',  position: 'ST',  x: 50, y: 16 },
      { id: 'lw',  position: 'LW',  x: 24, y: 22 },
    ],
  },
  {
    name: '3-5-2',
    slots: [
      { id: 'gk',  position: 'GK',  x: 50, y: 88 },
      { id: 'cb1', position: 'CB',  x: 65, y: 72 },
      { id: 'cb2', position: 'CB',  x: 50, y: 74 },
      { id: 'cb3', position: 'CB',  x: 35, y: 72 },
      { id: 'rwb', position: 'RB',  x: 82, y: 50 },
      { id: 'cm1', position: 'CM',  x: 65, y: 50 },
      { id: 'cm2', position: 'CM',  x: 50, y: 50 },
      { id: 'cm3', position: 'CM',  x: 35, y: 50 },
      { id: 'lwb', position: 'LB',  x: 18, y: 50 },
      { id: 'st1', position: 'ST',  x: 62, y: 18 },
      { id: 'st2', position: 'ST',  x: 38, y: 18 },
    ],
  },
  {
    name: '4-5-1',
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
]

export const getFormation = (name: string): FormationDefinition | undefined =>
  FORMATIONS.find((f) => f.name === name)
