import { profile } from '../content/profile'
import { useGameStore } from '../store/useGameStore'
import { Minimap } from './Minimap'

/** Always-on chrome while driving: name, minimap, controls hint, escape hatches. */
export function Hud() {
  const phase = useGameStore((s) => s.phase)
  const resetVehicle = useGameStore((s) => s.resetVehicle)
  if (phase !== 'driving') return null

  return (
    <>
      <header className="hud-brand">
        <strong>{profile.name}</strong>
        <span>{profile.role}</span>
      </header>
      <nav className="hud-actions">
        <button className="button button--ghost" onClick={resetVehicle} title="把車放回起點 (R)">
          重置 <kbd>R</kbd>
        </button>
        <a className="button button--ghost" href="?classic">
          簡易版
        </a>
      </nav>
      <div className="hud-map">
        <Minimap />
      </div>
      <p className="hud-hint">
        <kbd>W A S D</kbd> 開車 · <kbd>Space</kbd> 煞車 · <kbd>E</kbd> 進入
      </p>
    </>
  )
}
