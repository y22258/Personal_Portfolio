import { create } from 'zustand'
import { tokens } from '../design/tokens'
import { zoneById, type ZoneId } from '../content/zones'

/**
 * loading → ready (assets loaded, intro screen) → driving ⇄ zone
 */
export type Phase = 'loading' | 'ready' | 'driving' | 'zone'

export interface Spawn {
  position: [number, number, number]
  /** Rotation around Y. The car faces +Z at yaw 0. */
  yaw: number
}

interface GameState {
  phase: Phase
  /** Zone pad the car is currently parked on, if any. */
  nearbyZone: ZoneId | null
  /** Zone whose interior is currently shown. */
  activeZone: ZoneId | null
  selectedProject: string | null
  spawn: Spawn
  /** Bumped to remount the vehicle at `spawn`. */
  spawnKey: number
  /** True while the fade curtain covers the screen. */
  fading: boolean

  setReady: () => void
  start: () => void
  setNearbyZone: (id: ZoneId | null) => void
  enterZone: (id: ZoneId) => void
  exitZone: () => void
  resetVehicle: () => void
  selectProject: (id: string | null) => void
}

const DEFAULT_SPAWN: Spawn = { position: [0, 1, 6], yaw: Math.PI }

/** Park the car just outside a zone, facing the world centre. */
function spawnOutside(id: ZoneId): Spawn {
  const { position, radius } = zoneById[id]
  const len = Math.hypot(position[0], position[2]) || 1
  const dx = -position[0] / len
  const dz = -position[2] / len
  return {
    position: [position[0] + dx * (radius + 3), 1, position[2] + dz * (radius + 3)],
    yaw: Math.atan2(dx, dz),
  }
}

export const useGameStore = create<GameState>()((set, get) => {
  /** Fade out, swap the scene while the screen is covered, fade back in. */
  const fadeSwap = (apply: () => void) => {
    if (get().fading) return
    set({ fading: true })
    window.setTimeout(() => {
      apply()
      window.setTimeout(() => set({ fading: false }), 80)
    }, tokens.motion.fadeMs)
  }

  return {
    phase: 'loading',
    nearbyZone: null,
    activeZone: null,
    selectedProject: null,
    spawn: DEFAULT_SPAWN,
    spawnKey: 0,
    fading: false,

    setReady: () => {
      if (get().phase === 'loading') set({ phase: 'ready' })
    },
    start: () => set({ phase: 'driving' }),
    setNearbyZone: (id) => set({ nearbyZone: id }),

    enterZone: (id) =>
      fadeSwap(() => set({ phase: 'zone', activeZone: id, nearbyZone: null, selectedProject: null })),

    exitZone: () => {
      const { activeZone } = get()
      if (!activeZone) return
      fadeSwap(() =>
        set((s) => ({
          phase: 'driving',
          activeZone: null,
          spawn: spawnOutside(activeZone),
          spawnKey: s.spawnKey + 1,
        })),
      )
    },

    resetVehicle: () => set((s) => ({ spawn: DEFAULT_SPAWN, spawnKey: s.spawnKey + 1 })),
    selectProject: (id) => set({ selectedProject: id }),
  }
})
