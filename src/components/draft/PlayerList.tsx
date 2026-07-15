'use client'
import { useMemo } from 'react'
import type { ClubSeason, Position } from '@/types/game'
import PlayerCard, { type PickState } from './PlayerCard'
import { getEligiblePositions } from '@/lib/eligibility'

type Props = {
  clubSeason: ClubSeason
  emptyPositions: Position[]        // positions of the still-empty slots
  draftedPlayerNames: Set<string>   // by name — same person has a different id per club-season
  onPick: (playerId: string) => void
}

export default function PlayerList({ clubSeason, emptyPositions, draftedPlayerNames, onPick }: Props) {
  const rows = useMemo(() => {
    const emptySet = new Set(emptyPositions)
    const withState = clubSeason.players.map((player) => {
      const state: PickState = draftedPlayerNames.has(player.name)
        ? 'taken'
        : getEligiblePositions(player).some((pos) => emptySet.has(pos))
          ? 'pickable'
          : 'ineligible'
      return { player, state }
    })
    const order: Record<PickState, number> = { pickable: 0, ineligible: 1, taken: 2 }
    return withState.sort((a, b) => {
      if (order[a.state] !== order[b.state]) return order[a.state] - order[b.state]
      return b.player.rating - a.player.rating
    })
  }, [clubSeason.players, emptyPositions, draftedPlayerNames])

  return (
    <div className="flex flex-col gap-2 w-full max-w-md max-h-[50vh] overflow-y-auto pr-1">
      {rows.map(({ player, state }) => (
        <PlayerCard key={player.id} player={player} pickState={state} onPick={onPick} />
      ))}
    </div>
  )
}
