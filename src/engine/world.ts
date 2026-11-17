/** The road, its chapters' gates, the shops, the two kiosks and the procedurally generated scenery. */
import * as THREE from 'three'
import { CHAPTERS, THEMES, chIdx, chapterName, spineColor, type Theme } from '../content'
import { T } from '../i18n'
import { chColor } from '../content/constants'
import { blob, box, cone, cyl, geo, hipRoof, mat, mix, shade, signPlane } from './gfx'
import { FRONTIER, KNOWN_END, SEG, SEG_START, SIDE_LIMIT, chapterAtS, nCh, pathSlope, pathX } from './trail'
import { scene } from './state'

export interface Obstacle {
  x: number
  z: number
  r: number
  chunk?: number
}
export interface Blocker {
  x: number
  z: number
  hw: number
  hd: number
  rot: number
}
export interface Shop {
  th: Theme
  id: string
  group: THREE.Group
  pos: { x: number; z: number }
  approach: { x: number; z: number }
  s: number
  chapter: number
  beacon: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>
  color: string
  top: THREE.Vector3
  /** Game time until which the shop dances (dance ability). */
  cheer: number
}
export interface Kiosk {
  pos: { x: number; z: number }
  approach: { x: number; z: number }
  label: string
  top: THREE.Vector3
}
export interface Gate {
  g: THREE.Group
  x: number
  z: number
  op: number
}

export const obstacles: Obstacle[] = []
export const blockers: Blocker[] = []
export const shops: Shop[] = []
export const kiosks: Record<'catalog' | 'contact', Kiosk> = {} as Record<'catalog' | 'contact', Kiosk>
export const gates: Gate[] = []

/** Bumped whenever obstacles are added or removed, so the path planner knows to re-plan. */
export const worldVersion = { n: 0 }

function rnd(seed: number) {
  seed = (seed % 2147483646) + 1
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

export function groundColorAt(s: number) {
  const ci = chapterAtS(s)
  if (ci >= 0) return mix('#BFD79A', chColor(ci), 0.62)
  if (ci === -1) return '#C9DBA4'
  // Quantised so the infinite fog reuses a bounded set of materials.
  const t = Math.round(Math.min(1, (s - KNOWN_END) / 120) * 24) / 24
  return mix('#A9BC8E', '#7F8C7A', t)
}

/** Unquantised ground colour, used for the smooth blend on the 3D ground. */
function rawGround(s: number) {
  if (s >= KNOWN_END) return new THREE.Color(mix('#A9BC8E', '#7F8C7A', Math.min(1, (s - KNOWN_END) / 120)))
  return new THREE.Color(groundColorAt(s))
}
/** Chapter and fog boundaries, where the ground colour changes. */
const BOUNDS = () => [...SEG_START.slice(0, nCh), KNOWN_END]
const BLEND = 5
const smooth = (t: number) => t * t * (3 - 2 * t)

/** Ground colour at distance s, blended across each boundary so there is no hard edge. */
export function groundColorSmooth(s: number) {
  for (const b of BOUNDS()) {
    if (Math.abs(s - b) < BLEND) {
      const left = rawGround(b - BLEND)
      const right = rawGround(Math.max(s, b + 0.01))
      return left.lerp(right, smooth((s - (b - BLEND)) / (2 * BLEND)))
    }
  }
  return rawGround(s)
}

/* ---------------- procedural chunks ---------------- */

const CHUNK = 16
const ROWS = 16
const chunks = new Map<number, THREE.Group>()
const groundMat = new THREE.MeshLambertMaterial({ vertexColors: true })

/** One chunk of ground with per-row vertex colours (no overlap with its neighbours, so no z-fighting). */
function groundGeometry(s0: number) {
  const g = new THREE.PlaneGeometry(SIDE_LIMIT * 2 + 30, CHUNK, 1, ROWS)
  const pos = g.attributes.position
  const col = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    // Plane y runs +CHUNK/2 (far, larger s after the -90° tilt) to -CHUNK/2.
    const c = groundColorSmooth(s0 + CHUNK / 2 + pos.getY(i))
    col.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}

function buildChunk(j: number) {
  const s0 = j * CHUNK
  const s1 = s0 + CHUNK
  const sm = (s0 + s1) / 2
  const grp = new THREE.Group()
  scene.add(grp)
  const frontier = s0 >= KNOWN_END
  const g = new THREE.Mesh(groundGeometry(s0), groundMat)
  grp.userData.ground = g.geometry
  g.rotation.x = -Math.PI / 2
  g.position.set(pathX(sm), 0, -sm)
  g.receiveShadow = true
  grp.add(g)
  const R = rnd(j * 7919 + 13)
  for (let s = s0; s < s1; s += 2) {
    const fade = frontier ? Math.max(0, 1 - (s - KNOWN_END) / 90) : 1
    const x = pathX(s + 1)
    const a = -Math.atan(pathSlope(s + 1))
    if (fade > 0.05) {
      const q = Math.round(fade * 20) / 20
      const seg = box(4 * (0.45 + 0.55 * q), (s / 2) % 2 ? 0.064 : 0.06, 2.1, frontier ? mix('#B9A88A', groundColorAt(s), 1 - q) : '#D8C3A0', x, 0, -(s + 1), grp)
      seg.rotation.y = a
      seg.castShadow = false
    } else if (R() < 0.35) {
      const st = box(0.9, 0.06, 0.9, '#9A9484', x + (R() - 0.5) * 1.6, 0, -(s + 1), grp)
      st.castShadow = false
    }
  }
  const nDecor = frontier ? 9 : 6
  for (let k = 0; k < nDecor; k++) {
    const s = s0 + R() * CHUNK
    const side = R() < 0.5 ? -1 : 1
    const off = 4 + R() * (SIDE_LIMIT - 6)
    const x = pathX(s) + side * off
    const z = -s
    if (!frontier && shops.some((sh) => Math.hypot(x - sh.pos.x, z - sh.pos.z) < 6)) continue
    if (Object.values(kiosks).some((kk) => Math.hypot(x - kk.pos.x, z - kk.pos.z) < 5)) continue
    const pick = R()
    if (frontier) {
      if (pick < 0.55) tree(x, z, grp, true)
      else if (pick < 0.85) rock(x, z, grp, 0.6 + R() * 1.4)
      else stump(x, z, grp)
    } else {
      if (pick < 0.55) tree(x, z, grp, false)
      else if (pick < 0.8) crate(x, z, grp)
      else lamp(x, z, grp)
    }
  }
  chunks.set(j, grp)
  worldVersion.n++
}

/** Keep scenery generated around the player; drop chunks far behind or ahead. */
export function ensureChunks(s: number) {
  const j0 = Math.floor((s - 140) / CHUNK)
  const j1 = Math.floor((s + 150) / CHUNK)
  for (let j = Math.max(-2, j0); j <= j1; j++) if (!chunks.has(j)) buildChunk(j)
  for (const [j, grp] of chunks) {
    if (j < j0 - 2 || j > j1 + 2) {
      scene.remove(grp) // shared geometry/materials, except the chunk's own ground
      ;(grp.userData.ground as THREE.BufferGeometry | undefined)?.dispose()
      for (let i = obstacles.length - 1; i >= 0; i--) if (obstacles[i].chunk === j) obstacles.splice(i, 1)
      chunks.delete(j)
      worldVersion.n++
    }
  }
}

const chunkOf = (z: number) => Math.floor(-z / CHUNK)

function tree(x: number, z: number, parent: THREE.Object3D, wild: boolean) {
  const h = wild ? 1.7 : 1.3
  const c1 = wild ? '#5E8A55' : '#6FA35A'
  const c2 = wild ? '#729E64' : '#86B86C'
  cyl(0.16, 0.26, h, '#7A5236', x, 0, z, parent, 7)
  if (Math.round(x * 3 + z * 5) & 1 && !wild) {
    blob(1.15, c1, x, h + 0.75, z, parent, 1, 0.95, 1)
    blob(0.7, c2, x + 0.25, h + 1.75, z - 0.1, parent)
  } else {
    cone(1.15, 1.7, 7, c1, parent).position.set(x, h + 0.7, z)
    cone(0.85, 1.4, 7, c2, parent).position.set(x, h + 1.7, z)
  }
  obstacles.push({ x, z, r: 0.9, chunk: chunkOf(z) })
}
function rock(x: number, z: number, parent: THREE.Object3D, s: number) {
  blob(s * 0.62, '#8F8C84', x, s * 0.3, z, parent, 1.1, 0.75, 0.9)
  blob(s * 0.36, '#A7A39A', x + s * 0.4, s * 0.2, z + s * 0.2, parent, 1, 0.8, 1)
  obstacles.push({ x, z, r: s * 0.6, chunk: chunkOf(z) })
}
function stump(x: number, z: number, parent: THREE.Object3D) {
  cyl(0.34, 0.42, 0.5, '#6E4426', x, 0, z, parent, 8)
  cyl(0.3, 0.3, 0.03, '#C9A27E', x, 0.5, z, parent, 8)
  obstacles.push({ x, z, r: 0.5, chunk: chunkOf(z) })
}
function crate(x: number, z: number, parent: THREE.Object3D) {
  box(0.9, 0.9, 0.9, '#C98A3E', x, 0, z, parent)
  box(0.96, 0.1, 0.96, '#8E5A26', x, 0, z, parent)
  box(0.96, 0.1, 0.96, '#8E5A26', x, 0.8, z, parent)
  box(0.12, 0.9, 0.94, '#A8702E', x, 0, z, parent)
  obstacles.push({ x, z, r: 0.65, chunk: chunkOf(z) })
}
const lampGlowMat = new THREE.MeshBasicMaterial({ color: '#FFD98A' })
const smallIco = geo('ico.26', () => new THREE.IcosahedronGeometry(0.26, 0))
function lamp(x: number, z: number, parent: THREE.Object3D) {
  cyl(0.08, 0.14, 3, '#2B1D2E', x, 0, z, parent, 6)
  cyl(0.3, 0.2, 0.12, '#2B1D2E', x, 3.36, z, parent, 6)
  const gl = new THREE.Mesh(smallIco, lampGlowMat)
  gl.position.set(x, 3.18, z)
  parent.add(gl)
  obstacles.push({ x, z, r: 0.3, chunk: chunkOf(z) })
}

/* ---------------- landmarks (built once) ---------------- */

function gateAt(s: number, label: string, color: string, ruined: boolean) {
  const x = pathX(s)
  const a = -Math.atan(pathSlope(s))
  const g = new THREE.Group()
  g.position.set(x, 0, -s)
  g.rotation.y = a
  scene.add(g)
  box(0.5, 4, 0.5, '#2B1D2E', -3, 0, 0, g)
  box(0.5, ruined ? 2.2 : 4, 0.5, '#2B1D2E', 3, 0, 0, g)
  if (!ruined) box(6.6, 1.2, 0.5, '#2B1D2E', 0, 4, 0, g)
  else box(3.8, 0.9, 0.5, '#2B1D2E', -1.3, 3.6, 0, g).rotation.z = -0.12
  if (label) {
    signPlane(label, color, '#2B1D2E', ruined ? 3.4 : 6.2, 1.0, g, ruined ? -1.3 : 0, ruined ? 4.05 : 4.6, 0.27, 0)
    signPlane(label, color, '#2B1D2E', ruined ? 3.4 : 6.2, 1.0, g, ruined ? -1.3 : 0, ruined ? 4.05 : 4.6, -0.27, Math.PI)
  }
  for (const o of [-3, 3]) obstacles.push({ x: x + Math.cos(a) * o, z: -s - Math.sin(a) * o, r: 0.5 })
  // Gates fade out when they sit between the camera and the player, so they get their own materials.
  g.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh) {
      m.material = (m.material as THREE.Material).clone()
      ;(m.material as THREE.Material).transparent = true
      m.castShadow = false
    }
  })
  gates.push({ g, x, z: -s, op: 1 })
}

function buildShop(th: Theme, k: number, nInCh: number) {
  const i = chIdx(th.chapterId)
  const col = chColor(Math.max(0, i))
  const s = SEG_START[i] + 6 + (SEG[i] - 10) * ((k + 0.5) / nInCh)
  const side = k % 2 ? 1 : -1
  const nb = th.books.length
  const W = 4.6 + Math.min(4, Math.max(0, nb - 1)) * 0.9
  const H = 3.2 + Math.min(3, nb - 1) * 0.5
  const D = 3.6
  const p = { x: pathX(s) + side * (8 + D / 2), z: -s }
  const g = new THREE.Group()
  g.position.set(p.x, 0, p.z)
  const ry = (-side * Math.PI) / 2
  g.rotation.y = ry
  scene.add(g)
  box(W, H, D, col, 0, 0, 0, g)
  box(W + 0.4, 0.4, D + 0.4, '#2B1D2E', 0, H, 0, g)
  hipRoof(W + 0.5, D + 0.5, 1.5, shade(col, 0.62), H + 0.4, g)
  box(0.4, 0.9, 0.4, shade(col, 0.45), W * 0.28, H + 0.7, -D * 0.2, g)
  for (let a = 0; a < 5; a++) box(W / 5, 0.25, 1.0, a % 2 ? '#F4EBDD' : shade(col, 0.6), -W / 2 + W / 10 + (a * W) / 5, H - 0.9, D / 2 + 0.45, g)
  box(1.1, 1.9, 0.12, '#2B1D2E', W / 2 - 0.85, 0, D / 2 + 0.02, g)
  const winW = W - 2.2
  box(winW, 1.1, 0.12, '#FFF1DE', -W / 2 + 0.4 + winW / 2, 0.85, D / 2 + 0.02, g)
  th.books.forEach((b, j) => box(0.26, 0.55 + (j % 2) * 0.12, 0.1, spineColor(b), -W / 2 + 0.65 + j * 0.36, 0.95, D / 2 + 0.1, g))
  signPlane(th.title || T('未命名的主題', 'Untitled theme'), '#2B1D2E', '#F4EBDD', W - 0.2, 0.7, g, 0, H - 0.35, D / 2 + 0.07, 0)
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 14, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: '#F2B33D', transparent: true, opacity: 0.35, depthWrite: false }),
  )
  beacon.position.set(0, H + 7.5, 0)
  beacon.visible = false
  g.add(beacon)
  blockers.push({ x: p.x, z: p.z, hw: W / 2 + 0.2, hd: D / 2 + 0.2, rot: ry })
  shops.push({
    th,
    id: th.id,
    group: g,
    pos: p,
    approach: { x: p.x - side * (D / 2 + 1.6), z: p.z },
    s,
    chapter: i,
    beacon,
    color: col,
    top: new THREE.Vector3(p.x, H + 2.4, p.z),
    cheer: 0,
  })
}

function buildKiosk(key: 'catalog' | 'contact', label: string, color: string, s: number, side: number) {
  const x = pathX(s) + side * 6.5
  const z = -s
  const facing = (-side * Math.PI) / 2
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  g.rotation.y = facing
  scene.add(g)
  box(3, 2.4, 2, color, 0, 0, 0, g)
  box(3.4, 0.3, 2.4, '#2B1D2E', 0, 2.4, 0, g)
  hipRoof(3.5, 2.5, 1.0, shade(color, 0.6), 2.7, g)
  signPlane(label, '#2B1D2E', '#F4EBDD', 2.8, 0.6, g, 0, 2.0, 1.02, 0)
  box(0.9, 1.5, 0.1, '#2B1D2E', 0, 0, 1.02, g)
  blockers.push({ x, z, hw: 1.7, hd: 1.2, rot: facing })
  kiosks[key] = { pos: { x, z }, approach: { x: x - side * 2.4, z }, label, top: new THREE.Vector3(x, 3.6, z) }
}

function buildStart() {
  const x0 = pathX(0)
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(7, 24), mat('#E8D9C0'))
  plaza.rotation.x = -Math.PI / 2
  plaza.position.set(x0, 0.05, -2)
  plaza.receiveShadow = true
  scene.add(plaza)
  const post = new THREE.Group()
  post.position.set(x0 + 3.2, 0, 2.5)
  scene.add(post)
  box(0.35, 2.6, 0.35, '#6E4426', 0, 0, 0, post)
  signPlane(T('出發點', 'Start'), '#F4EBDD', '#2B1D2E', 2.2, 0.6, post, 0, 2.3, 0.2, 0)
  obstacles.push({ x: x0 + 3.2, z: 2.5, r: 0.4 })
  // Behind the start there is nothing: a low hedge closes it off.
  for (let x = -SIDE_LIMIT; x <= SIDE_LIMIT; x += 1.6) box(1.6, 0.9, 0.9, '#6FA35A', x0 + x, 0, 8, scene)
}

export function buildWorld() {
  CHAPTERS.forEach((_, i) => {
    const list = THEMES.filter((t) => chIdx(t.chapterId) === i)
    list.forEach((th, k) => buildShop(th, k, list.length))
  })
  buildStart()
  buildKiosk('catalog', T('圖書目錄', 'Catalogue'), '#F2B33D', 3, -1)
  buildKiosk('contact', T('聯絡站', 'Contact post'), '#7EC29A', KNOWN_END + 3, 1)
  CHAPTERS.forEach((c, i) => gateAt(SEG_START[i], chapterName(i) + (c.years ? '　' + c.years : ''), chColor(i), false))
  gateAt(FRONTIER, T('前方：尚未命名', 'Ahead: not yet named'), '#C9CED6', true)
}
