'use client'
import { useState } from 'react'
import { useGameStore } from '@/store/gameStore'
import Modal from './Modal'

/**
 * "‹ Home" in the top bar. Goes back to the landing page; when a game is in
 * progress it asks first, because the draft is lost.
 */
export default function HomeButton({ confirm = true }: { confirm?: boolean }) {
  const resetGame = useGameStore((s) => s.resetGame)
  const [asking, setAsking] = useState(false)

  return (
    <>
      <button
        type="button"
        className="gf-home"
        onClick={() => (confirm ? setAsking(true) : resetGame())}
        aria-label="Home: back to formation and difficulty"
      >
        <span aria-hidden="true" className="gf-home-arrow">‹</span>
        <span className="gf-logo gf-bar-logo">13–0</span>
        <span className="gf-home-label">Home</span>
      </button>
      {asking && (
        <Modal
          title="Leave this game?"
          onClose={() => setAsking(false)}
          actions={
            <>
              <button type="button" className="gf-btn" onClick={() => setAsking(false)}>Keep playing</button>
              <button type="button" className="gf-go gf-modal-go" onClick={resetGame}>Leave</button>
            </>
          }
        >
          <p>Your picks so far will be lost and you&apos;ll start again from formation and difficulty.</p>
        </Modal>
      )}
    </>
  )
}
