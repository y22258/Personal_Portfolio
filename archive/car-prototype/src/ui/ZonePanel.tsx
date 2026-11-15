import type { CSSProperties } from 'react'
import { zoneById } from '../content/zones'
import { useGameStore } from '../store/useGameStore'
import { sections } from './sections'

/** Side panel (bottom sheet on phones) with the readable content of the open zone. */
export function ZonePanel() {
  const activeZone = useGameStore((s) => s.activeZone)
  const exitZone = useGameStore((s) => s.exitZone)
  if (!activeZone) return null

  const zone = zoneById[activeZone]
  const Section = sections[activeZone]

  return (
    <aside className="zone-panel" style={{ '--zone': zone.color } as CSSProperties} aria-labelledby="zone-title">
      <header className="zone-panel__header">
        <div>
          <small>{zone.subtitle}</small>
          <h2 id="zone-title">{zone.title}</h2>
        </div>
        <button className="button" onClick={exitZone}>
          ← 回到世界 <kbd>Esc</kbd>
        </button>
      </header>
      <div className="zone-panel__body">
        <Section />
      </div>
    </aside>
  )
}
