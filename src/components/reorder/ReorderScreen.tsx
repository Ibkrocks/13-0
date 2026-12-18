'use client'
import { useState } from 'react'
import { useGameStore } from '@/store/gameStore'
import { isEligibleForSlot } from '@/lib/eligibility'
import { cardFace } from '@/lib/cardFace'
import GameFrame from '@/components/ui/GameFrame'
import HomeButton from '@/components/ui/HomeButton'
import Pitch, { PitchSlot } from '@/components/pitch/Pitch'
import FutCard from '@/components/card/FutCard'
import SquadSummary from './SquadSummary'

/** Squad review: tap two cards to swap them, then simulate. */
export default function ReorderScreen() {
  const { draftSlots, selectedFormation, swapPositions, setPhase } = useGameStore()
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
  const selectedSlot = draftSlots.find((s) => s.slotId === selectedSlotId) ?? null

  const canSwapWith = (slotId: string): boolean => {
    if (!selectedSlot || slotId === selectedSlot.slotId) return true
    const target = draftSlots.find((s) => s.slotId === slotId)
    if (!target) return false
    if (selectedSlot.player && !isEligibleForSlot(selectedSlot.player, target.position)) return false
    if (target.player && !isEligibleForSlot(target.player, selectedSlot.position)) return false
    return true
  }

  const handleTap = (slotId: string) => {
    if (!selectedSlotId) return setSelectedSlotId(slotId)
    if (selectedSlotId === slotId) return setSelectedSlotId(null)
    if (!canSwapWith(slotId)) return
    swapPositions(selectedSlotId, slotId)
    setSelectedSlotId(null)
  }

  if (!selectedFormation) return null

  return (
    <GameFrame className="gf-split">
      <header className="gf-bar">
        <HomeButton />
        <span>Squad review</span>
        <span className="gf-dim">{selectedFormation.name}</span>
      </header>

      <div className="gf-left">
        <Pitch className="gf-fill">
          {selectedFormation.slots.map((s) => {
            const slot = draftSlots.find((d) => d.slotId === s.id)
            if (!slot?.player || !slot.clubSeason) return null
            const face = cardFace(slot.player, slot.clubSeason)
            const state = slot.slotId === selectedSlotId ? 'selected' : selectedSlotId && !canSwapWith(slot.slotId) ? 'disabled' : 'normal'
            return (
              <PitchSlot key={s.id} x={s.x} y={s.y}>
                <FutCard face={face} size="pitch" state={state} onClick={() => handleTap(slot.slotId)}
                  label={`${slot.player.name} at ${slot.position}`} />
              </PitchSlot>
            )
          })}
        </Pitch>
      </div>

      <section className="gf-panel" aria-label="Squad summary">
        <div className="gf-panel-scroll gf-body">
          <SquadSummary />
          <div className="hint" style={{ borderRadius: 'calc(var(--u) * .5)', border: 0 }}>
            {selectedSlot?.player
              ? `Tap a lit card to swap with ${selectedSlot.player.name}`
              : 'Tap two players to swap their positions'}
          </div>
        </div>
        <div className="gf-foot">
          <button type="button" className="gf-go gf-cta" onClick={() => setPhase('simulating')}>
            Simulate season
          </button>
        </div>
      </section>
    </GameFrame>
  )
}
