import type { CSSProperties } from 'react'
import { zoneById } from '../content/zones'
import { useGameStore } from '../store/useGameStore'

/** Appears when the car is parked on a zone pad. */
export function EnterPrompt() {
  const phase = useGameStore((s) => s.phase)
  const nearbyZone = useGameStore((s) => s.nearbyZone)
  const enterZone = useGameStore((s) => s.enterZone)
  if (phase !== 'driving' || !nearbyZone) return null

  const zone = zoneById[nearbyZone]

  return (
    <div className="enter-prompt" style={{ '--zone': zone.color } as CSSProperties} role="status">
      <div>
        <small>{zone.subtitle}</small>
        <strong>{zone.title}</strong>
      </div>
      <button className="button button--primary" onClick={() => enterZone(zone.id)}>
        進入 <kbd>E</kbd>
      </button>
    </div>
  )
}
