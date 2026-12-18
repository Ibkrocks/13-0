'use client'

import { useState } from 'react'
import { FORMATION_FAMILIES } from '@/data/formations'
import { useGameStore } from '@/store/gameStore'
import type { Difficulty } from '@/types/game'
import GameFrame from '@/components/ui/GameFrame'
import Pitch, { PitchSlot } from '@/components/pitch/Pitch'
import EmptySlot from '@/components/card/EmptySlot'
import HowToPlay from '@/components/ui/HowToPlay'

const DIFFICULTIES: { id: Difficulty; name: string; sub: string }[] = [
  { id: 'easy', name: 'Easy', sub: 'Unlimited re-spins' },
  { id: 'normal', name: 'Normal', sub: '3 re-spins' },
  { id: 'hard', name: 'Hard', sub: 'No re-spins' },
]

/** The landing page: pick a formation family and style, a difficulty, then start. */
export default function FormationPicker() {
  const selectFormation = useGameStore((s) => s.selectFormation)
  const difficulty = useGameStore((s) => s.difficulty)
  const setDifficulty = useGameStore((s) => s.setDifficulty)

  const [familyName, setFamilyName] = useState('4-3-3')
  const family = FORMATION_FAMILIES.find((f) => f.family === familyName) ?? FORMATION_FAMILIES[0]
  const [variantName, setVariantName] = useState(family.default.variant)
  const current = family.variants.find((v) => v.variant === variantName) ?? family.default

  const chooseFamily = (name: string) => {
    const f = FORMATION_FAMILIES.find((x) => x.family === name)
    if (!f) return
    setFamilyName(name)
    setVariantName(f.default.variant)
  }

  return (
    <GameFrame className="landing">
      <header className="landing-head">
        {/* A plain link (not next/link) so clicking it reloads the page fresh */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full reload is intended */}
        <a href="/" className="gf-logo landing-logo" aria-label="13–0, reload the home page">13–0</a>
        <div className="landing-tag gf-dim">Build your dream XI. Go unbeaten.</div>
      </header>
      <div className="landing-help"><HowToPlay /></div>

      <section className="landing-fams" aria-labelledby="fam-label">
        <div id="fam-label" className="gf-label">Formation</div>
        <div className="landing-fam-list">
          {FORMATION_FAMILIES.map((f) => (
            <button
              key={f.family}
              type="button"
              className="gf-tile landing-fam"
              aria-pressed={f.family === family.family}
              onClick={() => chooseFamily(f.family)}
            >
              <span className="landing-nm">{f.family}</span>
              <span className="gf-dim landing-sub">{f.variants.length > 1 ? `${f.variants.length} styles` : ''}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="landing-pitch-wrap" aria-label={`${current.name} preview`}>
        <Pitch className="landing-pitch">
          {current.slots.map((s, i) => (
            <PitchSlot key={i} x={s.x} y={s.y} width={12.7}>
              <EmptySlot position={s.position} />
            </PitchSlot>
          ))}
        </Pitch>
        {family.variants.length > 1 && (
          <div className="landing-chips" role="group" aria-label="Style">
            {family.variants.map((v) => (
              <button
                key={v.variant}
                type="button"
                className="gf-chip"
                aria-pressed={v.variant === current.variant}
                onClick={() => setVariantName(v.variant)}
              >
                {v.variant}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="landing-right" aria-labelledby="diff-label">
        <div id="diff-label" className="gf-label">Difficulty</div>
        <div className="landing-diffs">
          {DIFFICULTIES.map((d) => (
            <button
              key={d.id}
              type="button"
              className="gf-tile landing-diff"
              aria-pressed={d.id === difficulty}
              onClick={() => setDifficulty(d.id)}
            >
              <div className="landing-nm landing-upper">{d.name}</div>
              <div className="gf-dim landing-sub">{d.sub}</div>
            </button>
          ))}
        </div>
        <button type="button" className="gf-go landing-go" onClick={() => selectFormation(current.name)}>
          Start draft
        </button>
      </section>
    </GameFrame>
  )
}
