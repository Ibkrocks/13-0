'use client'
import { useState, useMemo } from 'react'
import { useGameStore } from '@/store/gameStore'
import { pickState, eligibleOpenSlotIds } from '@/lib/draftUi'
import { cardFace } from '@/lib/cardFace'
import type { ClubSeason, Position } from '@/types/game'
import GameFrame from '@/components/ui/GameFrame'
import SlotMachine from './SlotMachine'
import DraftPitch from './DraftPitch'
import SquadPanel from './SquadPanel'
import DetailStrip from './DetailStrip'

const DIFFICULTY_NAME = { easy: 'Easy', normal: 'Normal', hard: 'Hard' } as const

export default function DraftScreen() {
  const {
    draftSlots,
    selectedFormation,
    difficulty,
    setCurrentSpin,
    draftPlayerToSlot,
    respinsLeft,
    spendRespin,
    clearSpin,
  } = useGameStore()

  const [landedCS, setLandedCS] = useState<ClubSeason | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [machineKey, setMachineKey] = useState(0)

  const filledCount = draftSlots.filter((s) => s.player !== null).length
  const respinLabel = Number.isFinite(respinsLeft) ? String(respinsLeft) : '∞'

  // Dead spin: nobody in the landed squad can fill an open slot (drafted names excluded)
  const isDeadSpin = useMemo(
    () => !!landedCS && !landedCS.players.some((p) => pickState(p, draftSlots) === 'pickable'),
    [landedCS, draftSlots]
  )

  const selected = landedCS?.players.find((p) => p.id === selectedId) ?? null
  const glowingSlotIds = selected ? eligibleOpenSlotIds(selected, draftSlots) : []
  const canFill: Position[] = glowingSlotIds
    .map((id) => draftSlots.find((s) => s.slotId === id)!.position)
    .filter((p, i, all) => all.indexOf(p) === i)

  const resetMachine = () => {
    setLandedCS(null)
    setSelectedId(null)
    setMachineKey((k) => k + 1)
  }

  const handleLanded = (cs: ClubSeason) => {
    setLandedCS(cs)
    setCurrentSpin(cs)
  }

  const handlePlace = (slotId: string) => {
    if (!selected || !glowingSlotIds.includes(slotId)) return
    draftPlayerToSlot(selected.id, slotId)
    resetMachine()
  }

  const handleRespin = () => {
    spendRespin()
    resetMachine()
  }

  const handleDeadSpin = () => {
    clearSpin()
    resetMachine()
  }

  if (!selectedFormation) return null

  return (
    <GameFrame className="draft">
      <header className="draft-bar">
        <span className="gf-logo draft-logo">13–0</span>
        <span>Pick <b>{Math.min(filledCount + 1, 11)}</b> of 11</span>
        <span className="gf-dim">{DIFFICULTY_NAME[difficulty]} · <b>{respinLabel}</b> re-spins left</span>
      </header>

      <div className="draft-pitch-wrap">
        <DraftPitch
          formation={selectedFormation}
          draftSlots={draftSlots}
          glowingSlotIds={glowingSlotIds}
          onPlace={handlePlace}
        />
      </div>

      <section className="draft-panel" aria-label="Squad">
        <div className="phead">
          <div className="phead-grow">
            <div className="phead-club">{landedCS ? landedCS.club : 'Spin for a club'}</div>
            <div className="phead-sub">
              {landedCS ? `${landedCS.season} · ${landedCS.country}` : `${draftSlots.length - filledCount} slots to fill`}
            </div>
          </div>
          {landedCS && !isDeadSpin && respinsLeft > 0 && (
            <button type="button" className="gf-btn" onClick={handleRespin}>Re-spin ({respinLabel})</button>
          )}
        </div>

        {!landedCS && <SlotMachine key={machineKey} onLanded={handleLanded} />}

        {landedCS && isDeadSpin && (
          <div className="dead">
            <p>No one at <b>{landedCS.club}</b> can fill your open slots.</p>
            <button type="button" className="gf-go dead-go" onClick={handleDeadSpin}>Free re-spin</button>
          </div>
        )}

        {landedCS && !isDeadSpin && (
          <>
            <SquadPanel
              clubSeason={landedCS}
              draftSlots={draftSlots}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            {selected ? (
              <DetailStrip face={cardFace(selected, landedCS)} canFill={canFill} />
            ) : (
              <div className="hint">Tap a player to see where he fits</div>
            )}
          </>
        )}
      </section>
    </GameFrame>
  )
}
