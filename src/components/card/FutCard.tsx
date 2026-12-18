import type { CardFace } from '@/lib/cardFace'
import type { CardTier } from '@/lib/cardTier'
import KitShirt from './KitShirt'

export const SHIELD = 'M12 26 C40 30 70 22 100 8 C130 22 160 30 188 26 L188 226 C188 244 170 252 150 258 L100 284 L50 258 C30 252 12 244 12 226 Z'
const INNER = 'M19 33 C44 36 72 29 100 16 C128 29 156 36 181 33 L181 224 C181 239 166 246 148 252 L100 276 L52 252 C34 246 19 239 19 224 Z'

const GRADIENT: Record<CardTier, string[]> = {
  gold: ['#fbeaa0', '#e3bd55', '#c9982e', '#f1d57a'],
  silver: ['#f6f8fa', '#cdd3d9', '#9fa7b0', '#e3e7eb'],
  bronze: ['#f1cca6', '#cf9563', '#a5663a', '#e2b085'],
}
const INK: Record<CardTier, string> = { gold: '#3b2a06', silver: '#1f2429', bronze: '#36190a' }

/** Squeeze text into `max` units when it would run wider (condensed font, ~0.5em per glyph). */
const fit = (text: string, fontSize: number, max: number) =>
  text.length * fontSize * 0.5 > max ? { textLength: max, lengthAdjust: 'spacingAndGlyphs' as const } : {}

type Props = {
  face: CardFace
  size: 'full' | 'panel' | 'pitch'
  state?: 'normal' | 'selected' | 'disabled'
  onClick?: () => void
  label?: string
  glow?: boolean // lit up as a place to move a player to
}

export default function FutCard({ face, size, state = 'normal', onClick, label, glow = false }: Props) {
  const gradId = `fut-${face.tier}`
  const ink = INK[face.tier]
  const name = face.name.toUpperCase()
  const showApps = size !== 'pitch'
  const nameY = showApps ? 190 : 198
  const apps = `${face.apps} ${face.apps === 1 ? 'APP' : 'APPS'}`

  const svg = (
    <svg viewBox="0 0 200 290" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          {GRADIENT[face.tier].map((c, i) => <stop key={i} offset={[0, 0.35, 0.65, 1][i]} stopColor={c} />)}
        </linearGradient>
      </defs>
      <path d={SHIELD} fill={`url(#${gradId})`} />
      <path d={INNER} fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="1.5" />
      <g fill={ink} textAnchor="middle" fontWeight="700" style={{ fontFamily: 'var(--font-game), Arial Narrow, sans-serif' }}>
        <text x="56" y="102" fontSize="62">{face.rating}</text>
        <text x="56" y="130" fontSize="25" fontWeight="600">{face.position}</text>
        <text x="100" y={nameY} fontSize="31" {...fit(name, 31, 156)}>{name}</text>
        {showApps && <rect x="40" y="202" width="120" height="1.5" opacity=".4" />}
        {size === 'panel' && <text x="100" y="231" fontSize="22" fontWeight="600">{apps}</text>}
        {size === 'full' && (
          <>
            <text x="100" y="226" fontSize="16" fontWeight="600" {...fit(`${face.club} · ${face.season}`.toUpperCase(), 16, 130)}>
              {`${face.club} · ${face.season}`.toUpperCase()}
            </text>
            <text x="100" y="250" fontSize="17" fontWeight="600" {...fit(apps, 17, 100)}>
              {face.otherPositions.length ? `${apps} | ${face.otherPositions.join(' · ')}` : apps}
            </text>
          </>
        )}
        <g transform="translate(97,50) scale(.74)">
          <KitShirt kit={face.kit} number={face.number} />
        </g>
      </g>
    </svg>
  )

  const flag = size === 'full' && face.flagCode
    ? <span className={`fi fi-${face.flagCode} fut-flag`} title={face.nationality} />
    : null

  // A tappable card stays a <button> even while greyed out, so it isn't
  // remounted (and doesn't replay its entrance animation) when its state flips.
  if (onClick) {
    return (
      <button type="button" className={glow ? 'fut fut-glow' : 'fut'} data-state={state} onClick={onClick}
        disabled={state === 'disabled'}
        aria-label={label ?? `${face.fullName}, ${face.position}, rated ${face.rating}`} aria-pressed={state === 'selected'}>
        {svg}{flag}
      </button>
    )
  }
  return (
    <div className="fut" data-state={state} role="img" aria-label={label ?? `${face.fullName}, ${face.position}, rated ${face.rating}`}>
      {svg}{flag}
    </div>
  )
}
