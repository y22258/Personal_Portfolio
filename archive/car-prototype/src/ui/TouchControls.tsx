import { useEffect, useState, type PointerEvent } from 'react'
import { useInput, type Controls } from '../input/inputStore'
import { useGameStore } from '../store/useGameStore'

const isTouch = () => window.matchMedia('(pointer: coarse)').matches

function HoldButton({ control, label }: { control: keyof Controls; label: string }) {
  const setControl = useInput((s) => s.setControl)
  const press = (pressed: boolean) => (e: PointerEvent) => {
    e.preventDefault()
    setControl(control, pressed)
  }
  return (
    <button
      className="touch-btn"
      aria-label={control}
      onPointerDown={press(true)}
      onPointerUp={press(false)}
      onPointerLeave={press(false)}
      onPointerCancel={press(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  )
}

/** On-screen pedals and steering for phones/tablets. */
export function TouchControls() {
  const phase = useGameStore((s) => s.phase)
  const [touch, setTouch] = useState(isTouch)

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    const onChange = () => setTouch(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  if (!touch || phase !== 'driving') return null

  return (
    <div className="touch-controls">
      <div className="touch-controls__group">
        <HoldButton control="left" label="◀" />
        <HoldButton control="right" label="▶" />
      </div>
      <div className="touch-controls__group touch-controls__group--stack">
        <HoldButton control="forward" label="▲" />
        <HoldButton control="backward" label="▼" />
      </div>
    </div>
  )
}
