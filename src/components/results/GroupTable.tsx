'use client'
import type { GroupTableRow } from '@/types/game'

export default function GroupTable({ table }: { table: GroupTableRow[] }) {
  return (
    <div className="gf-box" style={{ width: '100%' }}>
      <table className="gf-table">
        <thead>
          <tr>
            <th>Team</th>
            {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((h) => <th key={h}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {table.map((row, i) => (
            <tr key={row.team} className={`${row.isYou ? 'you' : ''} ${i === 1 ? 'cut' : ''}`}>
              <td style={{ whiteSpace: 'nowrap' }}>
                <span className="gf-dim" style={{ marginRight: 'calc(var(--u) * .8)' }}>{i + 1}</span>
                {row.team}
              </td>
              <td>{row.played}</td>
              <td>{row.won}</td>
              <td>{row.drawn}</td>
              <td>{row.lost}</td>
              <td>{row.goalsFor}</td>
              <td>{row.goalsAgainst}</td>
              <td>{row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}</td>
              <td><b>{row.points}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="gf-note">Top 2 advance to the knockouts</p>
    </div>
  )
}
