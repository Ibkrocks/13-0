'use client'
import type { PlayerSeasonStats } from '@/types/game'

const RANK_COLORS = ['text-yellow-400', 'text-zinc-300', 'text-amber-600']

export default function GoldenBoot({ stats }: { stats: PlayerSeasonStats[] }) {
  const top = stats.filter((s) => s.goals > 0).slice(0, 3)
  if (top.length === 0) return null

  return (
    <div className="w-full max-w-md">
      <p className="text-zinc-600 text-xs uppercase tracking-widest mb-2">Golden Boot</p>
      <div className="rounded-xl border border-zinc-800 divide-y divide-zinc-800/60">
        {top.map((s, i) => (
          <div key={s.playerId} className="flex items-center gap-3 px-4 py-2.5">
            <span className={`font-mono font-bold text-sm w-4 ${RANK_COLORS[i]}`}>{i + 1}</span>
            <span className="text-white text-sm font-semibold flex-1 truncate">{s.name}</span>
            <span className="text-white text-sm font-bold">{s.goals} {s.goals === 1 ? 'goal' : 'goals'}</span>
            <span className="text-zinc-500 text-xs">{s.assists} ast</span>
          </div>
        ))}
      </div>
    </div>
  )
}
