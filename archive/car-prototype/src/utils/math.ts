export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** Move `value` toward `target` by at most `step`. */
export const approach = (value: number, target: number, step: number) =>
  value < target ? Math.min(value + step, target) : Math.max(value - step, target)

/** Frame-rate independent lerp factor. */
export const damp = (lambda: number, dt: number) => 1 - Math.exp(-lambda * dt)

/** Small deterministic PRNG so the world layout is identical on every visit. */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Distance from point (px, pz) to the segment (ax, az)–(bx, bz) on the XZ plane. */
export function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax
  const dz = bz - az
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1)
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
}
