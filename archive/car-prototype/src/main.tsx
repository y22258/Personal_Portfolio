import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { applyCssTokens } from './design/tokens'
import { useInput } from './input/inputStore'
import { useGameStore } from './store/useGameStore'
import { vehicleState } from './world/vehicle/vehicleState'
import './styles/global.css'

applyCssTokens()

// Dev-only handle for poking at state from the console: __portfolio.game.getState()
if (import.meta.env.DEV) {
  Object.assign(window, { __portfolio: { game: useGameStore, input: useInput, vehicle: vehicleState } })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
