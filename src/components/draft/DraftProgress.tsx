'use client'
import type { DraftSlot } from '@/types/game'
import { ratingColor } from '@/lib/positionUtils'

type Props = {
  slots: DraftSlot[]
}

export default function DraftProgress({ slots }: Props) {
  return (
    <div className="flex flex-wrap gap-2 justify-center w-full max-w-xl">
      {slots.map((slot) => {
        const isDone = slot.player !== null
        return (
          <div
            key={slot.slotId}
            className={`
              flex flex-col items-center justify-center rounded-lg border px-3 py-2 min-w-[72px] text-center
              ${isDone ? 'border-zinc-600 bg-zinc-800' : 'border-zinc-800 bg-transparent'}
            `}
          >
            <p className={`text-xs font-mono font-bold ${isDone ? 'text-zinc-400' : 'text-zinc-700'}`}>
              {slot.position}
            </p>
            {isDone && slot.player ? (
              <>
                <p className="text-white text-xs font-semibold truncate max-w-[80px]">{slot.player.name.split(' ').at(-1)}</p>
                <p className={`text-xs font-bold ${ratingColor(slot.player.rating).split(' ')[0]}`}>{slot.player.rating}</p>
              </>
            ) : (
              <p className="text-xs mt-0.5 text-zinc-700">—</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
