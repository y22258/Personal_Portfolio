/**
 * Click-to-go navigation: plan, then track.
 *
 * The prototype steered with a local repulsion field, which can trap the walker in front of
 * concave obstacles (the back of a shop). Here a grid A* plans around every known obstacle
 * (inflated by the walker's radius), the path is shortened by line-of-sight string pulling,
 * and the walker tracks it waypoint by waypoint. It re-plans whenever scenery is generated
 * or removed, and when progress stalls.
 */
import { nav, player } from './state'
import { blockers, obstacles, worldVersion } from './world'

type P = { x: number; z: number }

const INFLATE = 0.9 // walker radius (0.75) + a little clearance
const MAX_CELLS = 90_000

let path: P[] = []
let idx = 0
let plannedAt = -1
let lastProgress = { t: 0, d: Infinity }

interface Grid {
  x0: number
  z0: number
  cs: number
  w: number
  h: number
  blocked: Uint8Array
}

function buildGrid(a: P, b: P): Grid {
  const pad = 14
  const x0 = Math.min(a.x, b.x) - pad
  const x1 = Math.max(a.x, b.x) + pad
  const z0 = Math.min(a.z, b.z) - pad
  const z1 = Math.min(7.5, Math.max(a.z, b.z) + pad)
  let cs = 0.6
  while (((x1 - x0) / cs) * ((z1 - z0) / cs) > MAX_CELLS) cs *= 1.25
  const w = Math.ceil((x1 - x0) / cs)
  const h = Math.ceil((z1 - z0) / cs)
  const blocked = new Uint8Array(w * h)

  // Everything behind the start hedge is off limits.
  for (let j = 0; j < h; j++) if (z0 + (j + 0.5) * cs > 7) blocked.fill(1, j * w, (j + 1) * w)

  for (const o of obstacles) {
    const r = o.r + INFLATE
    const i0 = Math.max(0, Math.floor((o.x - r - x0) / cs))
    const i1 = Math.min(w - 1, Math.floor((o.x + r - x0) / cs))
    const j0 = Math.max(0, Math.floor((o.z - r - z0) / cs))
    const j1 = Math.min(h - 1, Math.floor((o.z + r - z0) / cs))
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const cx = x0 + (i + 0.5) * cs
        const cz = z0 + (j + 0.5) * cs
        if (Math.hypot(cx - o.x, cz - o.z) < r) blocked[j * w + i] = 1
      }
  }
  for (const b of blockers) {
    const c = Math.cos(b.rot)
    const s = Math.sin(b.rot)
    const R = Math.hypot(b.hw, b.hd) + INFLATE
    const i0 = Math.max(0, Math.floor((b.x - R - x0) / cs))
    const i1 = Math.min(w - 1, Math.floor((b.x + R - x0) / cs))
    const j0 = Math.max(0, Math.floor((b.z - R - z0) / cs))
    const j1 = Math.min(h - 1, Math.floor((b.z + R - z0) / cs))
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const dx = x0 + (i + 0.5) * cs - b.x
        const dz = z0 + (j + 0.5) * cs - b.z
        const lx = dx * c - dz * s
        const lz = dx * s + dz * c
        const ex = Math.max(0, Math.abs(lx) - b.hw)
        const ez = Math.max(0, Math.abs(lz) - b.hd)
        if (Math.hypot(ex, ez) < INFLATE) blocked[j * w + i] = 1
      }
  }
  return { x0, z0, cs, w, h, blocked }
}

const cellOf = (g: Grid, p: P) => ({
  i: Math.min(g.w - 1, Math.max(0, Math.floor((p.x - g.x0) / g.cs))),
  j: Math.min(g.h - 1, Math.max(0, Math.floor((p.z - g.z0) / g.cs))),
})
const centre = (g: Grid, i: number, j: number): P => ({ x: g.x0 + (i + 0.5) * g.cs, z: g.z0 + (j + 0.5) * g.cs })

/** Nearest free cell to (i, j), searching outward ring by ring. */
function nearestFree(g: Grid, i: number, j: number) {
  if (!g.blocked[j * g.w + i]) return { i, j }
  for (let r = 1; r < 40; r++)
    for (let dj = -r; dj <= r; dj++)
      for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue
        const ii = i + di
        const jj = j + dj
        if (ii >= 0 && jj >= 0 && ii < g.w && jj < g.h && !g.blocked[jj * g.w + ii]) return { i: ii, j: jj }
      }
  return null
}

/** Binary min-heap keyed by f-score. */
class Heap {
  private ids: number[] = []
  constructor(private f: Float32Array) {}
  get size() {
    return this.ids.length
  }
  push(id: number) {
    const a = this.ids
    a.push(id)
    let k = a.length - 1
    while (k > 0) {
      const p = (k - 1) >> 1
      if (this.f[a[p]] <= this.f[a[k]]) break
      ;[a[p], a[k]] = [a[k], a[p]]
      k = p
    }
  }
  pop() {
    const a = this.ids
    const top = a[0]
    const last = a.pop()!
    if (a.length) {
      a[0] = last
      let k = 0
      for (;;) {
        const l = 2 * k + 1
        const r = l + 1
        let m = k
        if (l < a.length && this.f[a[l]] < this.f[a[m]]) m = l
        if (r < a.length && this.f[a[r]] < this.f[a[m]]) m = r
        if (m === k) break
        ;[a[m], a[k]] = [a[k], a[m]]
        k = m
      }
    }
    return top
  }
}

function astar(g: Grid, s: { i: number; j: number }, e: { i: number; j: number }) {
  const N = g.w * g.h
  const gs = new Float32Array(N).fill(Infinity)
  const f = new Float32Array(N).fill(Infinity)
  const from = new Int32Array(N).fill(-1)
  const closed = new Uint8Array(N)
  const start = s.j * g.w + s.i
  const goal = e.j * g.w + e.i
  const hfn = (id: number) => {
    const dx = Math.abs((id % g.w) - e.i)
    const dz = Math.abs(Math.floor(id / g.w) - e.j)
    return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz) // octile
  }
  gs[start] = 0
  f[start] = hfn(start)
  const open = new Heap(f)
  open.push(start)
  while (open.size) {
    const cur = open.pop()
    if (cur === goal) break
    if (closed[cur]) continue
    closed[cur] = 1
    const ci = cur % g.w
    const cj = Math.floor(cur / g.w)
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue
        const ni = ci + di
        const nj = cj + dj
        if (ni < 0 || nj < 0 || ni >= g.w || nj >= g.h) continue
        const nid = nj * g.w + ni
        if (g.blocked[nid] || closed[nid]) continue
        // No cutting corners between two blocked cells.
        if (di && dj && (g.blocked[cj * g.w + ni] || g.blocked[nj * g.w + ci])) continue
        const ng = gs[cur] + (di && dj ? Math.SQRT2 : 1)
        if (ng < gs[nid]) {
          gs[nid] = ng
          f[nid] = ng + hfn(nid)
          from[nid] = cur
          open.push(nid)
        }
      }
  }
  if (from[goal] < 0 && goal !== start) return null
  const cells: number[] = []
  for (let c = goal; c >= 0; c = from[c]) {
    cells.push(c)
    if (c === start) break
  }
  return cells.reverse()
}

function clearLine(g: Grid, a: P, b: P) {
  const d = Math.hypot(b.x - a.x, b.z - a.z)
  const n = Math.ceil(d / (g.cs * 0.5))
  for (let k = 1; k < n; k++) {
    const c = cellOf(g, { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n })
    if (g.blocked[c.j * g.w + c.i]) return false
  }
  return true
}

function plan(from: P, to: P): P[] | null {
  const g = buildGrid(from, to)
  const s = nearestFree(g, cellOf(g, from).i, cellOf(g, from).j)
  const ec = cellOf(g, to)
  const e = nearestFree(g, ec.i, ec.j)
  if (!s || !e) return null
  const cells = astar(g, s, e)
  if (!cells) return null
  const pts = cells.map((c) => centre(g, c % g.w, Math.floor(c / g.w)))
  // Keep the exact click point when it is reachable; otherwise stop at the nearest free spot.
  pts[pts.length - 1] = e.i === ec.i && e.j === ec.j ? { ...to } : pts[pts.length - 1]
  // String pulling: from each kept point, jump to the farthest point still in plain sight.
  const out: P[] = []
  let a: P = { ...from }
  let k = 0
  while (k < pts.length - 1) {
    let far = k + 1
    for (let m = pts.length - 1; m > k + 1; m--)
      if (clearLine(g, a, pts[m])) {
        far = m
        break
      }
    out.push(pts[far])
    a = pts[far]
    k = far
  }
  if (!out.length) out.push(pts[pts.length - 1])
  return out
}

export function setNavTarget(p: P, openId: string | null = null) {
  nav.target = { x: p.x, z: p.z }
  nav.pendingOpen = openId
  path = []
  idx = 0
  plannedAt = -1
}

export function clearNav() {
  nav.target = null
  nav.pendingOpen = null
  path = []
}

/** Desired walking direction (length ≤ 1) toward the target, or null when there is none / we arrived. */
export function navDirection(): { dx: number; dz: number; arrived: boolean } | null {
  const tgt = nav.target
  if (!tgt) return null
  const dGoal = Math.hypot(tgt.x - player.x, tgt.z - player.z)
  if (dGoal < 0.5) return { dx: 0, dz: 0, arrived: true }

  // Re-plan when the scenery changed, when stalled, or when we have no plan yet.
  const stalled = player.t - lastProgress.t > 1.5
  if (plannedAt !== worldVersion.n || !path.length || stalled) {
    path = plan({ x: player.x, z: player.z }, tgt) ?? [{ ...tgt }]
    idx = 0
    plannedAt = worldVersion.n
    lastProgress = { t: player.t, d: dGoal }
  }
  if (dGoal < lastProgress.d - 0.3) lastProgress = { t: player.t, d: dGoal }

  // Advance past waypoints we have reached.
  while (idx < path.length - 1 && Math.hypot(path[idx].x - player.x, path[idx].z - player.z) < 0.7) idx++
  const wp = path[idx]
  const last = path[path.length - 1]
  const dx = wp.x - player.x
  const dz = wp.z - player.z
  const d = Math.hypot(dx, dz) || 1
  // Ease in on the final point; the walker's own dynamics do the rest.
  const dEnd = Math.hypot(last.x - player.x, last.z - player.z)
  const slow = idx === path.length - 1 ? Math.min(1, dEnd / 1.6) : 1
  if (idx === path.length - 1 && dEnd < 0.5) return { dx: 0, dz: 0, arrived: true }
  return { dx: (dx / d) * slow, dz: (dz / d) * slow, arrived: false }
}

/** Remaining planned route, for drawing on the mini-map. */
export const navRoute = () => (nav.target ? path.slice(idx) : [])
