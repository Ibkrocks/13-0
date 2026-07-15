'use client'
import { useState } from 'react'
import { useGameStore } from '@/store/gameStore'
import PlayerNode from './PlayerNode'

export default function PitchView() {
  const { draftSlots, selectedFormation, swapPositions } = useGameStore()
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)

  const handleTap = (slotId: string) => {
    if (!selectedSlotId) {
      // Nothing selected → select this one
      setSelectedSlotId(slotId)
      return
    }
    if (selectedSlotId === slotId) {
      // Tapped same → deselect
      setSelectedSlotId(null)
      return
    }
    // Two different slots selected → swap
    swapPositions(selectedSlotId, slotId)
    setSelectedSlotId(null)
  }

  return (
    <div className="relative w-full" style={{ aspectRatio: '2 / 3' }}>

      {/* Pitch SVG background */}
      <svg
        viewBox="0 0 100 150"
        className="absolute inset-0 w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Green surface */}
        <rect width="100" height="150" fill="#166534" />

        {/* Alternating stripe bands */}
        {[0,1,2,3,4,5,6].map(i => (
          <rect key={i} x="0" y={i * 21.4} width="100" height="10.7"
            fill="rgba(0,0,0,0.06)" />
        ))}

        {/* Outer boundary */}
        <rect x="3" y="3" width="94" height="144" fill="none"
          stroke="rgba(255,255,255,0.45)" strokeWidth="0.7" />

        {/* Centre line */}
        <line x1="3" y1="75" x2="97" y2="75"
          stroke="rgba(255,255,255,0.4)" strokeWidth="0.5" />

        {/* Centre circle */}
        <circle cx="50" cy="75" r="11" fill="none"
          stroke="rgba(255,255,255,0.4)" strokeWidth="0.5" />

        {/* Centre spot */}
        <circle cx="50" cy="75" r="0.9" fill="rgba(255,255,255,0.45)" />

        {/* Top penalty area (attacking) */}
        <rect x="21" y="3" width="58" height="22" fill="none"
          stroke="rgba(255,255,255,0.35)" strokeWidth="0.5" />

        {/* Top 6-yard box */}
        <rect x="35" y="3" width="30" height="10" fill="none"
          stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />

        {/* Top penalty spot */}
        <circle cx="50" cy="19" r="0.8" fill="rgba(255,255,255,0.4)" />

        {/* Bottom penalty area (defensive) */}
        <rect x="21" y="125" width="58" height="22" fill="none"
          stroke="rgba(255,255,255,0.35)" strokeWidth="0.5" />

        {/* Bottom 6-yard box */}
        <rect x="35" y="137" width="30" height="10" fill="none"
          stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />

        {/* Bottom penalty spot */}
        <circle cx="50" cy="130" r="0.8" fill="rgba(255,255,255,0.4)" />

        {/* Goals */}
        <rect x="41" y="0.5" width="18" height="3" fill="none"
          stroke="rgba(255,255,255,0.5)" strokeWidth="0.5" />
        <rect x="41" y="146.5" width="18" height="3" fill="none"
          stroke="rgba(255,255,255,0.5)" strokeWidth="0.5" />
      </svg>

      {/* Player nodes */}
      {draftSlots.map((slot) => {
        // Look up the x,y coordinates from the formation definition
        const posSlot = selectedFormation?.slots.find((ps) => ps.id === slot.slotId)
        if (!posSlot || !slot.player) return null

        return (
          <PlayerNode
            key={slot.slotId}
            slot={slot}
            x={posSlot.x}
            y={posSlot.y}
            isSelected={selectedSlotId === slot.slotId}
            onTap={() => handleTap(slot.slotId)}
          />
        )
      })}

      {/* Swap hint — shown when a player is selected */}
      {selectedSlotId && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/60 backdrop-blur-sm border border-white/20 text-white text-[11px] whitespace-nowrap z-20">
          Tap another player to swap · tap again to cancel
        </div>
      )}
    </div>
  )
}
