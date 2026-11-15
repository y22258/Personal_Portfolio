import { useGameStore } from '../store/useGameStore'
import { EnterPrompt } from './EnterPrompt'
import { Hud } from './Hud'
import { LoadingScreen } from './LoadingScreen'
import { TouchControls } from './TouchControls'
import { ZonePanel } from './ZonePanel'

function FadeCurtain() {
  const fading = useGameStore((s) => s.fading)
  return <div className={`fade-curtain${fading ? ' is-visible' : ''}`} aria-hidden />
}

/** All DOM UI layered over the canvas. */
export function Overlay() {
  return (
    <div className="overlay">
      <Hud />
      <EnterPrompt />
      <ZonePanel />
      <TouchControls />
      <LoadingScreen />
      <FadeCurtain />
    </div>
  )
}
