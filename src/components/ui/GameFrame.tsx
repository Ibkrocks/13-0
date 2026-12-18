import type { ReactNode } from 'react'

/**
 * The 880:520 game screen. On desktop it fills the window height with no page
 * scroll; below 768px it is full width and the page scrolls.
 */
export default function GameFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <main className="gf-page">
      <div className={`gf ${className}`}>{children}</div>
    </main>
  )
}
