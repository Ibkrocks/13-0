import { useMemo } from 'react'
import type { ClubSeason, DraftSlot } from '@/types/game'
import { cardFace } from '@/lib/cardFace'
import { pickState } from '@/lib/draftUi'
import FutCard from '@/components/card/FutCard'

type Props = {
  clubSeason: ClubSeason
  draftSlots: DraftSlot[]
  selectedId: string | null
  onSelect: (playerId: string) => void
}

/** The landed squad as panel cards, five per row, best first. Only pickable players can be tapped. */
export default function SquadPanel({ clubSeason, draftSlots, selectedId, onSelect }: Props) {
  const players = useMemo(
    () => [...clubSeason.players].sort((a, b) => b.rating - a.rating),
    [clubSeason]
  )
  return (
    <div className="squad-grid gf-scroll">
      {players.map((p) => {
        const state = pickState(p, draftSlots)
        const face = cardFace(p, clubSeason)
        return (
          <FutCard
            key={p.id}
            face={face}
            size="panel"
            state={state !== 'pickable' ? 'disabled' : p.id === selectedId ? 'selected' : 'normal'}
            onClick={() => onSelect(p.id)}
            label={`${p.name}, ${p.position}, rated ${p.rating}${state === 'taken' ? ', already in your XI' : state === 'ineligible' ? ', no open slot' : ''}`}
          />
        )
      })}
    </div>
  )
}
