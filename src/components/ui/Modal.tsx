'use client'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type Props = {
  title: string
  onClose: () => void
  children: ReactNode
  actions: ReactNode
}

/**
 * A themed pop-up over the game screen. Rendered on <body> so it covers the
 * window even when the page is scrolled. Escape or a click outside closes it.
 */
export default function Modal({ title, onClose, children, actions }: Props) {
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    boxRef.current?.querySelector<HTMLElement>('button')?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="gf-modal-back" onClick={onClose}>
      <div
        ref={boxRef}
        className="gf-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gf-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="gf-modal-title" className="gf-modal-title">{title}</h2>
        <div className="gf-modal-body">{children}</div>
        <div className="gf-modal-actions">{actions}</div>
      </div>
    </div>,
    document.body
  )
}
