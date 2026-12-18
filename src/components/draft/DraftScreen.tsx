'use client'
import { useState, useMemo } from 'react'
import { useGameStore } from '@/store/gameStore'
import { pickState, eligibleOpenSlotIds, moveTargetIds } from '@/lib/draftUi'
import { cardFace } from '@/lib/cardFace'
import type { ClubSeason, Position } from '@/types/game'
import GameFrame from '@/components/ui/GameFrame'
import HomeButton from '@/components/ui/HomeButton'
import HowToPlay from '@/components/ui/HowToPlay'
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
    swapPositions,
  } = useGameStore()

  const [landedCS, setLandedCS] = useState<ClubSeason | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [machineKey, setMachineKey] = useState(0)
  // A placed player picked up to move to another slot
  const [movingSlotId, setMovingSlotId] = useState<string | null>(null)

  const filledCount = draftSlots.filter((s) => s.player !== null).length
  const respinLabel = Number.isFinite(respinsLeft) ? String(respinsLeft) : '∞'

  // Dead spin: nobody in the landed squad can fill an open slot (drafted names excluded)
  const isDeadSpin = useMemo(
    () => !!landedCS && !landedCS.players.some((p) => pickState(p, draftSlots) === 'pickable'),
    [landedCS, draftSlots]
  )

  const selected = landedCS?.players.find((p) => p.id === selectedId) ?? null
  const placeSlotIds = selected ? eligibleOpenSlotIds(selected, draftSlots) : []
  const moveSlotIds = movingSlotId ? moveTargetIds(movingSlotId, draftSlots) : []
  const glowingSlotIds = movingSlotId ? moveSlotIds : placeSlotIds
  const moving = draftSlots.find((s) => s.slotId === movingSlotId)?.player ?? null
  const canFill: Position[] = placeSlotIds
    .map((id) => draftSlots.find((s) => s.slotId === id)!.position)
    .filter((p, i, all) => all.indexOf(p) === i)

  const resetMachine = () => {
    setLandedCS(null)
    setSelectedId(null)
    setMovingSlotId(null)
    setMachineKey((k) => k + 1)
  }

  const handleLanded = (cs: ClubSeason) => {
    setLandedCS(cs)
    setCurrentSpin(cs)
  }

  const handleSelectSquadPlayer = (playerId: string) => {
    setMovingSlotId(null)
    setSelectedId(playerId)
  }

  const handleSlotTap = (slotId: string) => {
    // Moving a placed player: tap him again to cancel, a lit slot to move/swap
    if (movingSlotId) {
      if (slotId === movingSlotId) return setMovingSlotId(null)
      if (moveSlotIds.includes(slotId)) {
        swapPositions(movingSlotId, slotId)
        return setMovingSlotId(null)
      }
    }
    const slot = draftSlots.find((s) => s.slotId === slotId)
    // Placing the selected squad player in a lit open slot
    if (!slot?.player) {
      if (!selected || !placeSlotIds.includes(slotId)) return
      draftPlayerToSlot(selected.id, slotId)
      resetMachine()
      return
    }
    // Tapping a placed player picks him up to move
    setSelectedId(null)
    setMovingSlotId(slotId)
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
    <GameFrame className="gf-split">
      <header className="gf-bar">
        <HomeButton confirm={filledCount > 0} />
        <span>Pick <b>{Math.min(filledCount + 1, 11)}</b> of 11</span>
        <span className="gf-bar-right">
          <span className="gf-dim">{DIFFICULTY_NAME[difficulty]} · <b>{respinLabel}</b> re-spins left</span>
          <HowToPlay compact />
        </span>
      </header>

      <div className="gf-left">
        <DraftPitch
          formation={selectedFormation}
          draftSlots={draftSlots}
          glowingSlotIds={glowingSlotIds}
          movingSlotId={movingSlotId}
          onSlotTap={handleSlotTap}
        />
      </div>

      <section className="gf-panel" aria-label="Squad">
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

        {!landedCS && (
          <SlotMachine
            key={machineKey}
            onLanded={handleLanded}
            tip={filledCount > 0 && !moving ? <><b>Tip</b>Tap a player on your pitch to move him to another position.</> : undefined}
          />
        )}

        {landedCS && isDeadSpin && (
          <div className="dead">
            <p>No one at <b>{landedCS.club}</b> can fill your open slots.</p>
            <p className="gf-dim" style={{ fontSize: 'calc(var(--u) * 1.3)' }}>Move a player on the pitch to make room, or take a free re-spin.</p>
            <button type="button" className="gf-go dead-go" onClick={handleDeadSpin}>Free re-spin</button>
          </div>
        )}

        {landedCS && !isDeadSpin && (
          <>
            <SquadPanel
              clubSeason={landedCS}
              draftSlots={draftSlots}
              selectedId={selectedId}
              onSelect={handleSelectSquadPlayer}
            />
            {selected && <DetailStrip face={cardFace(selected, landedCS)} canFill={canFill} />}
            {!selected && !moving && <div className="hint">Tap a player to see where he fits · tap your XI to move them</div>}
          </>
        )}

        {moving && (
          <div className="hint" aria-live="polite">
            {moveSlotIds.length > 0
              ? `Moving ${moving.name} — tap a glowing slot, or tap him again to cancel`
              : `${moving.name} has nowhere else to go — tap him again to cancel`}
          </div>
        )}
      </section>
    </GameFrame>
  )
}
