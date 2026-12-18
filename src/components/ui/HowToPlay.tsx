'use client'
import { useState } from 'react'
import Modal from './Modal'

const STEPS = [
  ['Spin', 'Land on a random Champions League squad from 2009–10 to 2013–14.'],
  ['Pick', 'Tap a player. The slots he can play light up on your pitch. Tap one to place him.'],
  ['Move', 'Tap a player already on your pitch to move him to another position he can play, or swap him with someone, to make room.'],
  ['Win', 'With all 11 picked, review your XI and simulate the season. 13 wins from 13 games is perfect.'],
] as const

/** A "How to play" button and its pop-up. `compact` shows just "?". */
export default function HowToPlay({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={compact ? 'gf-help' : 'gf-btn'}
        onClick={() => setOpen(true)}
        aria-label="How to play"
      >
        {compact ? '?' : 'How to play'}
      </button>
      {open && (
        <Modal
          title="How to play"
          onClose={() => setOpen(false)}
          actions={<button type="button" className="gf-go gf-modal-go" onClick={() => setOpen(false)}>Got it</button>}
        >
          <ol className="gf-steps">
            {STEPS.map(([name, text], i) => (
              <li key={name}>
                <b>{i + 1}. {name}</b>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </Modal>
      )}
    </>
  )
}
