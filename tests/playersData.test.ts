import { describe, it, expect } from 'vitest'
import playersData from '../data/players.json'
import type { ClubSeason } from '@/types/game'

const clubs = playersData as ClubSeason[]

// Drafted-player dedupe keys on the exact `name` string (the same person has a
// different id per club-season). That only works if the dataset spells a
// recurring player's name identically in every season. This test locks that
// assumption in by grouping players on their normalized surname — derived from
// the `name` field itself, since id suffixes are unreliable for disambiguated
// ids like `eto-o` or `kaka-return` — and requiring every group with multiple
// spellings to be a known set of genuinely different people.
const DISTINCT_PEOPLE_WITH_SHARED_SURNAME: Record<string, string[]> = {
  milito: ['Gabriel Milito', 'Diego Milito'],
  diarra: ['Lassana Diarra', 'Mahamadou Diarra'],
  jong: ['Siem de Jong', 'Luuk de Jong', 'Nigel de Jong'],
  boateng: ['Jerome Boateng', 'Kevin-Prince Boateng'],
}

function surnameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip diacritics
    .toLowerCase()
    .replace(/[^a-z ]/g, '') // strip punctuation (Eto'o → etoo)
    .trim()
    .split(' ')
    .pop()!
}

describe('players.json name consistency', () => {
  it('spells every recurring player identically across club-seasons', () => {
    const namesBySurname = new Map<string, Set<string>>()
    for (const cs of clubs) {
      for (const p of cs.players) {
        const key = surnameKey(p.name)
        if (!namesBySurname.has(key)) namesBySurname.set(key, new Set())
        namesBySurname.get(key)!.add(p.name)
      }
    }

    const violations: string[] = []
    for (const [surname, names] of namesBySurname) {
      if (names.size <= 1) continue
      const allowed = DISTINCT_PEOPLE_WITH_SHARED_SURNAME[surname]
      const sorted = [...names].sort()
      if (!allowed || sorted.join('|') !== [...allowed].sort().join('|')) {
        violations.push(`${surname}: ${sorted.join(' | ')}`)
      }
    }
    expect(violations).toEqual([])
  })

  it('no player naturally plays a slot-only position (LWB/RWB)', () => {
    for (const cs of clubs) {
      for (const p of cs.players) {
        expect(['LWB', 'RWB'], p.id).not.toContain(p.position)
      }
    }
  })
})
