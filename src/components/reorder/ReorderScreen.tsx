'use client'
import { useGameStore } from '@/store/gameStore'
import PitchView from './PitchView'
import SquadSummary from './SquadSummary'

export default function ReorderScreen() {
  const setPhase = useGameStore((s) => s.setPhase)

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center px-4 py-6 gap-5">

      {/* Header */}
      <div className="flex items-center justify-between w-full max-w-sm">
        <h1 className="text-white font-bold text-2xl tracking-tight">13–0</h1>
        <p className="text-zinc-500 text-xs uppercase tracking-widest">Squad Review</p>
      </div>

      {/* Instruction */}
      <p className="text-zinc-500 text-sm text-center">
        Tap two players to swap their positions
      </p>

      {/* Pitch */}
      <div className="w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl">
        <PitchView />
      </div>

      {/* Squad stats */}
      <SquadSummary />

      {/* CTA */}
      <button
        onClick={() => setPhase('simulating')}
        className="w-full max-w-sm py-4 rounded-2xl bg-white text-zinc-950 font-bold text-lg tracking-wide hover:bg-zinc-100 active:scale-95 transition-all mt-auto cursor-pointer"
      >
        Simulate →
      </button>
    </div>
  )
}
