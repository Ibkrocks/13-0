import { useId } from 'react'
import type { Kit } from '@/data/kits'

const SHIRT = 'M36 8 L50 4 Q60 14 70 4 L84 8 L112 28 L98 48 L86 40 L86 104 L34 104 L34 40 L22 48 L8 28 Z'
const LEFT_SLEEVE = 'M36 8 L8 28 L22 48 L34 40 Z'
const RIGHT_SLEEVE = 'M84 8 L112 28 L98 48 L86 40 Z'
const STRIPE_X = [21, 47, 73, 99]

/**
 * A plain drawn shirt, seen from the back, in a 120×110 box. Use inside an
 * <svg>. The squad number sits upper-middle; no number when it's unknown.
 */
export default function KitShirt({ kit, number }: { kit: Kit; number: number | null }) {
  const clipId = useId()
  const patterned = kit.stripes || kit.band || kit.sleeves
  return (
    <g>
      {patterned ? (
        <>
          <clipPath id={clipId}><path d={SHIRT} /></clipPath>
          <g clipPath={`url(#${clipId})`}>
            <rect width="120" height="110" fill={kit.body} />
            {kit.stripes && STRIPE_X.map((x) => <rect key={x} x={x} width="13" height="110" fill={kit.stripes} />)}
            {kit.band && <rect x="44" width="32" height="110" fill={kit.band} />}
            {kit.sleeves && <><path d={LEFT_SLEEVE} fill={kit.sleeves} /><path d={RIGHT_SLEEVE} fill={kit.sleeves} /></>}
          </g>
          <path d={SHIRT} fill="none" stroke={kit.outline} strokeWidth="1.5" />
        </>
      ) : (
        <path d={SHIRT} fill={kit.body} stroke={kit.outline} strokeWidth="1.5" />
      )}
      <path d="M50 4 Q60 14 70 4" fill="none" stroke={kit.collar} strokeWidth="3" />
      {number !== null && (
        <text
          x="60" y="62" textAnchor="middle" fontSize="38" fontWeight="700" fill={kit.number}
          stroke={kit.stripes || kit.band ? kit.outline : undefined} strokeWidth={kit.stripes || kit.band ? 0.8 : undefined}
        >
          {number}
        </text>
      )}
    </g>
  )
}
