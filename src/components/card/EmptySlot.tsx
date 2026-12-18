import type { Position } from '@/types/game'
import { SHIELD } from './FutCard'

/** A dashed card outline with the slot's position. Glowing = "place him here". */
export default function EmptySlot({ position, glow = false, onClick }: { position: Position; glow?: boolean; onClick?: () => void }) {
  const svg = (
    <svg viewBox="0 0 200 290" aria-hidden="true">
      <path
        d={SHIELD}
        fill={glow ? 'rgba(255,226,122,.22)' : 'rgba(0,0,0,.28)'}
        stroke={glow ? '#ffe27a' : 'rgba(255,255,255,.6)'}
        strokeWidth={glow ? 5 : 4}
        strokeDasharray={glow ? undefined : '12 9'}
      />
      <g fill={glow ? '#fff3b0' : 'rgba(255,255,255,.85)'} textAnchor="middle" fontWeight="700" style={{ fontFamily: 'var(--font-game), Arial Narrow, sans-serif' }}>
        <text x="100" y={glow ? 138 : 165} fontSize={position.length > 2 ? 50 : 58}>{position}</text>
        {glow && <text x="100" y="182" fontSize="24" letterSpacing="2">PLACE</text>}
      </g>
    </svg>
  )
  // Stays a <button> whether lit or not, so lighting up doesn't remount it
  if (onClick) {
    return (
      <button type="button" className={glow ? 'fut fut-glow' : 'fut'} data-empty="" onClick={onClick}
        aria-label={glow ? `Place in ${position}` : `Open ${position} slot`}>
        {svg}
      </button>
    )
  }
  return <div className="fut" role="img" aria-label={`Open ${position} slot`}>{svg}</div>
}
