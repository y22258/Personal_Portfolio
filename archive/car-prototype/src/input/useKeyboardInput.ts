import { useEffect } from 'react'
import { useInput, type Controls } from './inputStore'
import { useGameStore } from '../store/useGameStore'

const KEYMAP: Record<string, keyof Controls> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'backward',
  ArrowDown: 'backward',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'brake',
}

/** Driving keys plus E/Enter (enter zone), Esc (leave zone) and R (reset car). */
export function useKeyboardInput() {
  useEffect(() => {
    const { setControl, releaseAll } = useInput.getState()

    const onDown = (e: KeyboardEvent) => {
      const control = KEYMAP[e.code]
      if (control) {
        setControl(control, true)
        if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
      }
      if (e.repeat) return

      const game = useGameStore.getState()
      if ((e.code === 'KeyE' || e.code === 'Enter') && game.phase === 'driving' && game.nearbyZone) {
        e.preventDefault()
        game.enterZone(game.nearbyZone)
      } else if (e.code === 'Escape' && game.phase === 'zone') {
        game.exitZone()
      } else if (e.code === 'KeyR' && game.phase === 'driving') {
        game.resetVehicle()
      }
    }

    const onUp = (e: KeyboardEvent) => {
      const control = KEYMAP[e.code]
      if (control) setControl(control, false)
    }

    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', releaseAll)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', releaseAll)
    }
  }, [])
}
