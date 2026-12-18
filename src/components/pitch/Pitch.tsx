import type { CSSProperties, ReactNode } from 'react'

/** The green pitch. Children are placed with <PitchSlot>. */
export default function Pitch({ children, className = '', style }: { children?: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`gf-pitch ${className}`} style={style}>
      <svg className="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <g fill="none" stroke="rgba(255,255,255,.28)" strokeWidth=".5" vectorEffect="non-scaling-stroke">
          <rect x="3" y="3" width="94" height="94" vectorEffect="non-scaling-stroke" />
          <line x1="3" y1="50" x2="97" y2="50" vectorEffect="non-scaling-stroke" />
          <ellipse cx="50" cy="50" rx="11" ry="10" vectorEffect="non-scaling-stroke" />
          <rect x="27" y="3" width="46" height="15" vectorEffect="non-scaling-stroke" />
          <rect x="27" y="82" width="46" height="15" vectorEffect="non-scaling-stroke" />
          <rect x="39" y="3" width="22" height="6" vectorEffect="non-scaling-stroke" />
          <rect x="39" y="91" width="22" height="6" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      {children}
    </div>
  )
}

/** Formation y (strikers ≈14, keeper 88) spread over the pitch so cards fit top to bottom. */
const spreadY = (y: number) => (y - 16) * 1.07 + 12

/** Centres its child on the formation's x/y (%). Width is a % of the pitch width. */
export function PitchSlot({ x, y, width = 14, children }: { x: number; y: number; width?: number; children: ReactNode }) {
  return (
    <div className="gf-slot" style={{ left: `${x}%`, top: `${spreadY(y)}%`, width: `${width}%` }}>
      {children}
    </div>
  )
}
