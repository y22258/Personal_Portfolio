/**
 * Mutable game state shared by the engine modules. Changes every frame,
 * so it lives here as plain objects rather than in the React store.
 */
import './colorspace'
import * as THREE from 'three'
import type { HeroKey } from '../content/constants'

export const scene = new THREE.Scene()
export const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 260)
export const SKY_KNOWN = new THREE.Color('#F6D7B0')
export const SKY_FOG = new THREE.Color('#C7CCD3')
scene.background = SKY_KNOWN.clone()
scene.fog = new THREE.Fog(SKY_KNOWN.clone(), 55, 120)

export const cam = { yaw: 0.35, pitch: 0.78, dist: 17 }

export const player = {
  group: new THREE.Group(),
  body: null as THREE.Group | null,
  lamp: null as THREE.Mesh | null,
  x: 0,
  z: 2,
  vx: 0,
  vz: 0,
  ax: 0,
  az: 0,
  heading: Math.PI,
  level: 1,
  chapter: -99,
  mode: 0,
  /** Game clock in seconds (only advances while the page is visible). */
  t: 0,
  /** Farthest distance reached along the trail. */
  maxS: 0,
}
scene.add(player.group)

export interface Lantern {
  g: THREE.Group
  x: number
  z: number
}

export const hero = {
  key: 'book' as HeroKey,
  orbit: [] as THREE.Group[],
  drone: null as THREE.Group | null,
  rotors: [] as THREE.Mesh[],
  fx: null as { type: HeroKey; t: number } | null,
  cdUntil: 0,
  boostUntil: 0,
  revealUntil: 0,
  jump: 0,
  idleT: 0,
  /** Left Shift held: sprinting. */
  sprint: false,
  /** Reader's ability: lying on the sofa bed (start time, end time, the sofa). */
  lounge: null as { t0: number; until: number; sofa: THREE.Group } | null,
  lanterns: [] as Lantern[],
}

/** Click-to-go / tour target and what to open on arrival. */
export const nav = {
  target: null as { x: number; z: number } | null,
  pendingOpen: null as string | null,
}

/** Keyboard state for movement keys. */
export const keys: Record<string, boolean> = {}

/** Mini-map exploration grid. */
export const CELL = 4
export const explored = new Set<string>()
export function markExplored(x = player.x, z = player.z, R = 4) {
  const cx = Math.floor(x / CELL)
  const cz = Math.floor(z / CELL)
  for (let i = -R; i <= R; i++) for (let k = -R; k <= R; k++) if (i * i + k * k <= R * R) explored.add(cx + i + ',' + (cz + k))
}
