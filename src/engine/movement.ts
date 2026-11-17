/**
 * How the walker moves: the velocity follows the commanded velocity through a second-order
 * system. Chapter 1 is badly damped (it wobbles and overshoots); every chapter after that is
 * better damped — "the control gets better as I learn" (DESIGN.md §5).
 *
 * Integrated at a fixed 120 Hz so the feel is identical on a 30 fps phone and a 144 Hz monitor.
 */
import { SIDE_LIMIT, pathX, sOf } from './trail'
import { hero, player } from './state'
import { blockers, obstacles } from './world'

/** Damping ratio and natural frequency per walking mode (0–3). */
const ZETA = [0.22, 0.5, 0.8, 1.0]
const WN = [7, 8, 9, 9]
export const SPEED = 6.4
/** Speed multiplier while Shift is held. */
export const SPRINT = 1.7
const H = 1 / 120

let acc = 0

/** Advance the walker by one rendered frame toward the commanded direction (|dir| ≤ 1). */
export function simulate(frameDt: number, dx: number, dz: number) {
  const spd = SPEED * (player.t < hero.boostUntil ? 1.75 : 1) * (hero.sprint ? SPRINT : 1)
  const tvx = dx * spd
  const tvz = dz * spd
  const m = Math.max(0, Math.min(3, player.mode))
  const zeta = ZETA[m]
  const wn = WN[m]
  acc = Math.min(acc + frameDt, 0.1)
  while (acc >= H) {
    player.ax += (wn * wn * (tvx - player.vx) - 2 * zeta * wn * player.ax) * H
    player.az += (wn * wn * (tvz - player.vz) - 2 * zeta * wn * player.az) * H
    player.vx += player.ax * H
    player.vz += player.az * H
    player.x += player.vx * H
    player.z += player.vz * H
    collide()
    acc -= H
  }
}

function collide() {
  const pr = 0.75
  // The dancer can hop over small obstacles mid-jump.
  if (!(hero.key === 'dance' && hero.jump > 0.12 && hero.jump < 0.9))
    for (const o of obstacles) {
      const dx = player.x - o.x
      const dz = player.z - o.z
      const d = Math.hypot(dx, dz)
      const m = o.r + pr
      if (d < m && d > 1e-4) {
        player.x = o.x + (dx / d) * m
        player.z = o.z + (dz / d) * m
      }
    }
  for (const b of blockers) {
    const c = Math.cos(b.rot)
    const s = Math.sin(b.rot)
    const dx = player.x - b.x
    const dz = player.z - b.z
    const lx = dx * c - dz * s
    const lz = dx * s + dz * c
    const qx = Math.max(-b.hw, Math.min(b.hw, lx))
    const qz = Math.max(-b.hd, Math.min(b.hd, lz))
    const ex = lx - qx
    const ez = lz - qz
    const d = Math.hypot(ex, ez)
    if (d < pr) {
      let fx: number
      let fz: number
      if (d > 1e-4) {
        fx = qx + (ex / d) * pr
        fz = qz + (ez / d) * pr
      } else {
        const ox = b.hw - Math.abs(lx)
        const oz = b.hd - Math.abs(lz)
        if (ox < oz) {
          fx = (Math.sign(lx) || 1) * (b.hw + pr)
          fz = lz
        } else {
          fx = lx
          fz = (Math.sign(lz) || 1) * (b.hd + pr)
        }
      }
      player.x = b.x + fx * c + fz * s
      player.z = b.z - fx * s + fz * c
    }
  }
  if (player.z > 7) player.z = 7
  const px = pathX(sOf(player.z))
  if (player.x > px + SIDE_LIMIT) player.x = px + SIDE_LIMIT
  if (player.x < px - SIDE_LIMIT) player.x = px - SIDE_LIMIT
}

/** Sensor-fusion chapters: nudge keyboard steering away from nearby obstacles. */
export function avoid(dirx: number, dirz: number): [number, number] {
  let ax = 0
  let az = 0
  for (const o of obstacles) {
    const dx = player.x - o.x
    const dz = player.z - o.z
    const d = Math.hypot(dx, dz)
    const R = o.r + 2.2
    if (d < R && d > 1e-3) {
      const w = (R - d) / R
      ax += (dx / d) * w
      az += (dz / d) * w
    }
  }
  for (const b of blockers) {
    const dx = player.x - b.x
    const dz = player.z - b.z
    const d = Math.hypot(dx, dz)
    const R = Math.max(b.hw, b.hd) + 2
    if (d < R && d > 1e-3) {
      const w = ((R - d) / R) * 0.8
      ax += (dx / d) * w
      az += (dz / d) * w
    }
  }
  const x = dirx + ax * 1.4
  const z = dirz + az * 1.4
  const l = Math.hypot(x, z) || 1
  return [x / l, z / l]
}

export function resetMotion() {
  player.vx = player.vz = player.ax = player.az = 0
  acc = 0
}
