/**
 * three.js primitives used to build the whole world.
 *
 * Geometries and materials are cached and shared, so throwing away a terrain
 * chunk only detaches meshes — nothing per-chunk ever needs disposing, and walking
 * into the fog forever cannot leak GPU memory.
 */
import './colorspace'
import * as THREE from 'three'

const matCache = new Map<string, THREE.MeshLambertMaterial>()
const matFCache = new Map<string, THREE.MeshLambertMaterial>()
const geoCache = new Map<string, THREE.BufferGeometry>()

export const mat = (c: string) => {
  let m = matCache.get(c)
  if (!m) matCache.set(c, (m = new THREE.MeshLambertMaterial({ color: c })))
  return m
}
export const matF = (c: string) => {
  let m = matFCache.get(c)
  if (!m) matFCache.set(c, (m = new THREE.MeshLambertMaterial({ color: c, flatShading: true })))
  return m
}

/** Cached geometry by key; values are rounded so near-identical sizes share one buffer. */
export function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key)
  if (!g) geoCache.set(key, (g = make()))
  return g as T
}
const r3 = (n: number) => Math.round(n * 1000) / 1000

export const boxGeo = geo('box', () => new THREE.BoxGeometry(1, 1, 1))
const icoGeo = geo('ico', () => new THREE.IcosahedronGeometry(1, 0))

export function box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, parent: THREE.Object3D) {
  const m = new THREE.Mesh(boxGeo, mat(color))
  m.scale.set(w, h, d)
  m.position.set(x, y + h / 2, z)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}

export function cyl(
  rt: number,
  rb: number,
  h: number,
  color: string | null,
  x: number,
  y: number,
  z: number,
  parent: THREE.Object3D,
  seg = 10,
  material?: THREE.Material,
) {
  const g = geo(`cyl:${r3(rt)}:${r3(rb)}:${r3(h)}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg))
  const m = new THREE.Mesh(g, material ?? matF(color ?? '#ffffff'))
  m.position.set(x, y + h / 2, z)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}

export function cone(r: number, h: number, seg: number, color: string, parent: THREE.Object3D) {
  const m = new THREE.Mesh(geo(`cone:${r3(r)}:${r3(h)}:${seg}`, () => new THREE.ConeGeometry(r, h, seg)), matF(color))
  m.castShadow = true
  parent.add(m)
  return m
}

export function blob(r: number, color: string, x: number, y: number, z: number, parent: THREE.Object3D, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(icoGeo, matF(color))
  m.position.set(x, y, z)
  m.scale.set(r * sx, r * sy, r * sz)
  m.rotation.y = x * 1.7 + z * 0.9
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}

export function hipRoof(w: number, d: number, h: number, color: string, y: number, parent: THREE.Object3D) {
  const g = geo(`roof:${r3(h)}`, () => {
    const c = new THREE.ConeGeometry(Math.SQRT1_2, h, 4)
    c.rotateY(Math.PI / 4)
    return c
  })
  const m = new THREE.Mesh(g, matF(color))
  m.scale.set(w, 1, d)
  m.position.set(0, y + h / 2, 0)
  m.castShadow = true
  parent.add(m)
  return m
}

export function shade(hex: string, f: number) {
  const c = new THREE.Color(hex)
  c.multiplyScalar(f)
  return '#' + c.getHexString()
}

export function mix(a: string, b: string, t: number) {
  const c = new THREE.Color(a)
  c.lerp(new THREE.Color(b), t)
  return '#' + c.getHexString()
}

function textTexture(text: string, bg: string, fg: string, w: number, h: number) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = fg
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let size = Math.floor(h * 0.56)
  do {
    ctx.font = '500 ' + size + 'px "Noto Sans TC", sans-serif'
    size -= 2
  } while (ctx.measureText(text).width > w * 0.92 && size > 10)
  ctx.fillText(text, w / 2, h / 2 + 2)
  const t = new THREE.CanvasTexture(cv)
  t.magFilter = THREE.NearestFilter
  t.minFilter = THREE.LinearFilter
  return t
}

/** Every sign's material, so the night theme can dim them together. */
export const signMats: THREE.MeshBasicMaterial[] = []

export function signPlane(
  text: string,
  bg: string,
  fg: string,
  w: number,
  h: number,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  ry = 0,
) {
  const sm = new THREE.MeshBasicMaterial({ map: textTexture(text, bg, fg, 512, Math.round((512 * h) / w)), fog: true })
  signMats.push(sm)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm)
  m.position.set(x, y, z)
  m.rotation.y = ry
  parent.add(m)
  return m
}

/** Free a subtree whose geometries/materials are NOT from the shared caches (e.g. rebuilt character props). */
export function disposeOwned(root: THREE.Object3D) {
  const shared = new Set<unknown>([...geoCache.values(), ...matCache.values(), ...matFCache.values()])
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    if (!shared.has(mesh.geometry)) mesh.geometry.dispose()
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const m of mats) if (!shared.has(m)) m.dispose()
  })
}
