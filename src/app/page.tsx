'use client'
import { useGameStore } from '@/store/gameStore'
import FormationPicker from '@/components/formation/FormationPicker'
import DraftScreen from '@/components/draft/DraftScreen'
import ReorderScreen from '@/components/reorder/ReorderScreen'
import SimulateScreen from '@/components/simulate/SimulateScreen'
import ResultsScreen from '@/components/results/ResultsScreen'

export default function Home() {
  const phase = useGameStore((s) => s.phase)

  if (phase === 'formation') return <FormationPicker />
  if (phase === 'drafting') return <DraftScreen />
  if (phase === 'reordering') return <ReorderScreen />
  if (phase === 'simulating') return <SimulateScreen />
  if (phase === 'results') return <ResultsScreen />

  // Placeholder for phases we'll build later
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-white text-2xl">
      Phase: {phase} — coming soon
    </div>
  )
}
