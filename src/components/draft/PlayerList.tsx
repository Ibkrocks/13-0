'use client'
import { useMemo } from 'react'
import type { ClubSeason, Position } from '@/types/game'
import PlayerCard from './PlayerCard'
import { isExactMatch, isGroupMatch } from '@/lib/positionUtils'

type Props = {
  clubSeason: ClubSeason
  slotPosition: Position
  draftedPlayerIds: Set<string>
  onPick: (playerId: string) => void
}

export default function PlayerList({ clubSeason, slotPosition, draftedPlayerIds, onPick }: Props) {
  const sorted = useMemo(() => {
    return [...clubSeason.players].sort((a, b) => {
      const aExact = isExactMatch(a.position, slotPosition) ? 0 : isGroupMatch(a.position, slotPosition) ? 1 : 2
      const bExact = isExactMatch(b.position, slotPosition) ? 0 : isGroupMatch(b.position, slotPosition) ? 1 : 2
      if (aExact !== bExact) return aExact - bExact
      return b.rating - a.rating
    })
  }, [clubSeason.players, slotPosition])

  const available = sorted.filter((p) => !draftedPlayerIds.has(p.id))
  const taken = sorted.filter((p) => draftedPlayerIds.has(p.id))

  return (
    <div className="flex flex-col gap-2 w-full max-w-md max-h-[50vh] overflow-y-auto pr-1">
      {/* Available players */}
      {available.map((player) => (
        <PlayerCard
          key={player.id}
          player={player}
          slotPosition={slotPosition}
          onPick={onPick}
          alreadyDrafted={false}
        />
      ))}

      {/* Already drafted (greyed out, shown at bottom) */}
      {taken.length > 0 && (
        <>
          <p className="text-zinc-600 text-xs uppercase tracking-widest pt-2 pb-1 px-1">Already drafted</p>
          {taken.map((player) => (
            <PlayerCard
              key={player.id}
              player={player}
              slotPosition={slotPosition}
              onPick={onPick}
              alreadyDrafted
            />
          ))}
        </>
      )}
    </div>
  )
}
