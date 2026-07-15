import { describe, it, expect } from 'vitest'
import playersData from '../data/players.json'
import type { ClubSeason } from '@/types/game'

const clubs = playersData as ClubSeason[]

// Drafted-player dedupe keys on the exact `name` string (the same person has a
// different id per club-season). That only works if the dataset spells a
// recurring player's name identically in every season. This test locks that
// assumption in: any id-lastname shared by multiple distinct full names must be
// a known pair of genuinely different people.
const DISTINCT_PEOPLE_WITH_SHARED_LASTNAME: Record<string, string[]> = {
  milito: ['Gabriel Milito', 'Diego Milito'],
  jong: ['Siem de Jong', 'Nigel de Jong'],
}

describe('players.json name consistency', () => {
  it('spells every recurring player identically across club-seasons', () => {
    const namesByLastname = new Map<string, Set<string>>()
    for (const cs of clubs) {
      for (const p of cs.players) {
        const lastname = p.id.split('-').pop()!
        if (!namesByLastname.has(lastname)) namesByLastname.set(lastname, new Set())
        namesByLastname.get(lastname)!.add(p.name)
      }
    }

    const violations: string[] = []
    for (const [lastname, names] of namesByLastname) {
      if (names.size <= 1) continue
      const allowed = DISTINCT_PEOPLE_WITH_SHARED_LASTNAME[lastname]
      const sorted = [...names].sort()
      if (!allowed || sorted.join('|') !== [...allowed].sort().join('|')) {
        violations.push(`${lastname}: ${sorted.join(' | ')}`)
      }
    }
    expect(violations).toEqual([])
  })
})
