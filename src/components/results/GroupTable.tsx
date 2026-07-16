'use client'
import type { GroupTableRow } from '@/types/game'

export default function GroupTable({ table }: { table: GroupTableRow[] }) {
  return (
    <div className="w-full max-w-md rounded-xl border border-zinc-800 overflow-hidden">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-zinc-900/80 text-zinc-500">
            <th className="text-left px-3 py-2 font-medium">Team</th>
            {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((h) => (
              <th key={h} className="px-1.5 py-2 font-medium text-center">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.map((row, i) => (
            <tr
              key={row.team}
              className={`
                ${row.isYou ? 'bg-white/10 text-white font-semibold' : 'text-zinc-400'}
                ${i === 1 ? 'border-b border-dashed border-zinc-700' : ''}
              `}
            >
              <td className="px-3 py-2 text-left whitespace-nowrap">
                <span className="text-zinc-600 mr-2 font-mono">{i + 1}</span>
                {row.team}
              </td>
              <td className="px-1.5 py-2 text-center">{row.played}</td>
              <td className="px-1.5 py-2 text-center">{row.won}</td>
              <td className="px-1.5 py-2 text-center">{row.drawn}</td>
              <td className="px-1.5 py-2 text-center">{row.lost}</td>
              <td className="px-1.5 py-2 text-center">{row.goalsFor}</td>
              <td className="px-1.5 py-2 text-center">{row.goalsAgainst}</td>
              <td className="px-1.5 py-2 text-center">
                {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
              </td>
              <td className="px-1.5 py-2 text-center font-bold">{row.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[10px] text-zinc-600 px-3 py-1.5 bg-zinc-900/50">Top 2 advance to the knockouts</p>
    </div>
  )
}
