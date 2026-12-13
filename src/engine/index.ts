/**
 * Engine entry: renderer, main loop, camera, input, floating labels and the mini-map.
 * Mounted once by <Stage />; everything else talks to it through the store and ./actions.
 */
import * as THREE from 'three'
import { CHAPTERS, domOf } from '../content'
import { MODES } from '../content/constants'
import { T } from '../i18n'
import { useUI, type Prompt } from '../store'
import { theme } from '../theme'
import { initMusic, setMusicStyle } from '../audio/music'
import { closeOverlay, endTour, freeRoam, openKiosk, openShop, tourLen, tourStop, walkTo } from './actions'
import { buildPlayer, characterReady, loadCharacters } from './character'
import { LEGACY_LIGHT } from './colorspace'
import { cyl, mat, signMats } from './gfx'
import { HEROES, afterMove, cycleHero, endLounge, heroMove, lounging, setHero, tickHero } from './hero'
import { avoid, simulate } from './movement'
import { clearNav, navDirection, navRoute } from './nav'
import { spawn } from './particles'
import { CELL, SKY_FOG, SKY_KNOWN, cam, camera, explored, hero, keys, markExplored, nav, player, scene } from './state'
import { KNOWN_END, chapterAtS, nCh, pathX, sOf } from './trail'
import { buildWorld, ensureChunks, gates, kiosks, shops } from './world'

const ui = () => useUI.getState()

/* ---------------- renderer & lights ---------------- */

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.outputColorSpace = THREE.LinearSRGBColorSpace

const hemi = new THREE.HemisphereLight('#FFF4E0', '#8E7A66', 0.52 * LEGACY_LIGHT)
scene.add(hemi)
const sun = new THREE.DirectionalLight('#FFE6C2', 0.5 * LEGACY_LIGHT)
sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 110 })
scene.add(sun, sun.target)
/** Lights the face on the select screen. */
const fill = new THREE.DirectionalLight('#FFF4E0', 0)
scene.add(fill, fill.target)
/** The lamp the walker carries into the fog. */
const lantern = new THREE.PointLight('#FFD98A', 0, 16, 1.6)
scene.add(lantern)
/** 暗房 (dark theme): the window of the shop you are next to glows warm. */
const shopLight = new THREE.PointLight('#FFD38A', 0, 14, 1.4)
scene.add(shopLight)
/** 0 = day, 1 = night; eases toward the chosen theme so the street dims like a lamp, not a cut. */
let nightK = theme() === 'dark' ? 1 : 0
const NIGHT_SKY = new THREE.Color('#0B0907')
const NIGHT_FOG = new THREE.Color('#050403')
const dayCol = new THREE.Color()
const shopPos = new THREE.Vector3()
/** Little stage under the character on the select screen. */
const ped = new THREE.Group()
ped.visible = false
scene.add(ped)

/** Phones: cap the resolution a little lower — sharp enough on a small screen, much cheaper to draw. */
const touchDevice = window.matchMedia('(pointer: coarse)').matches

function resize() {
  const w = window.innerWidth
  const h = window.innerHeight
  renderer.setPixelRatio(Math.min(touchDevice ? 1.5 : 2, window.devicePixelRatio || 1))
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
}

/* ---------------- chapter / HUD state ---------------- */

function setChapter(ci: number) {
  if (ci === player.chapter) return
  player.chapter = ci
  const lvl = ci >= 0 ? Math.min(4, ci + 1) : ci === -2 ? Math.min(4, nCh) : 1
  if (lvl !== player.level || !player.body) {
    player.level = lvl
    buildPlayer(lvl)
  }
  const before = player.mode
  if (ci >= 0) player.mode = CHAPTERS[ci].mode ?? Math.min(ci, 3)
  else if (ci === -2) player.mode = 3
  else player.mode = CHAPTERS[0]?.mode ?? 0
  ui().set({ chapter: ci, level: player.level, mode: player.mode })
  // Tell the visitor when the walking control gets better, so the growth is noticed.
  if (player.mode > before && ci >= 0 && ui().overlay !== 'intro')
    ui().set({ growth: { mode: player.mode, chapter: ci, n: (ui().growth?.n ?? 0) + 1 } })
}
export const modeLabel = (ci: number, mode: number) => (ci === -2 ? T('探索中（燈亮著）', 'exploring (lamp on)') : MODES[mode])

/* ---------------- prompt (bottom-centre dialog) ---------------- */

let lastPromptKey = ''
let near: { kind: 'shop'; id: string } | { kind: 'catalog' | 'contact'; label: string } | null = null

function setPrompt(p: Prompt | null) {
  const key = p ? JSON.stringify(p) : ''
  if (key !== lastPromptKey) {
    lastPromptKey = key
    ui().set({ prompt: p })
  }
}

function updatePrompt() {
  const { tour } = ui()
  if (tour.active && tour.idx >= 0) {
    const s = tourStop(tour.idx)
    const arrived = !nav.target
    if (s.kind === 'shop') setPrompt({ kind: 'tour-shop', idx: tour.idx, len: tourLen(), themeId: s.shop.id, arrived })
    else if (s.kind === 'contact') setPrompt({ kind: 'tour-contact', idx: tour.idx, len: tourLen(), arrived })
    else setPrompt({ kind: 'tour-edge', arrived })
    return
  }
  if (near) {
    setPrompt(near.kind === 'shop' ? { kind: 'near-shop', themeId: near.id } : { kind: 'near-kiosk', key: near.kind, label: near.label })
    return
  }
  const s = sOf(player.z)
  if (s > KNOWN_END + 4) {
    setPrompt({ kind: 'fog', walked: Math.floor(s - KNOWN_END), farthest: Math.floor(Math.max(0, player.maxS - KNOWN_END)) })
    return
  }
  setPrompt(null)
}

export function interactNear() {
  if (!near) return
  if (near.kind === 'shop') openShop(near.id)
  else openKiosk(near.kind)
}

/* ---------------- floating labels ---------------- */

const tagsRoot = document.createElement('div')
tagsRoot.className = 'tag-layer'
const tagEls = new Map<string, HTMLDivElement>()
const tv = new THREE.Vector3()

function drawTags() {
  const w = window.innerWidth
  const h = window.innerHeight
  const reveal = player.t < hero.revealUntil
  const { bm, overlay } = ui()
  const items = [
    ...shops.map((sh) => ({
      id: sh.id,
      text: sh.th.title + (reveal && sh.th.summary ? '｜' + sh.th.summary : ''),
      top: sh.top,
      hi: !!bm && sh.th.doms.includes(bm),
      d: Math.hypot(player.x - sh.pos.x, player.z - sh.pos.z),
    })),
    ...Object.entries(kiosks).map(([k, kk]) => ({
      id: 'k-' + k,
      text: kk.label,
      top: kk.top,
      hi: false,
      d: Math.hypot(player.x - kk.pos.x, player.z - kk.pos.z),
    })),
  ]
  for (const it of items) {
    let el = tagEls.get(it.id)
    if (!el) {
      el = document.createElement('div')
      el.className = 'tag'
      tagsRoot.appendChild(el)
      tagEls.set(it.id, el)
    }
    const show = !overlay && (it.d < (reveal ? 75 : 14) || (it.hi && it.d < 70))
    tv.copy(it.top).project(camera)
    if (!show || tv.z > 1) {
      el.hidden = true
      continue
    }
    el.hidden = false
    if (el.textContent !== it.text) el.textContent = it.text
    el.classList.toggle('hi', it.hi)
    el.style.left = ((tv.x + 1) / 2) * w + 'px'
    el.style.top = ((1 - tv.y) / 2) * h + 'px'
  }
}

/* ---------------- mini-map ---------------- */

let mini: HTMLCanvasElement | null = null
let mctx: CanvasRenderingContext2D | null = null
const MINI_SPAN = 110

function w2m(x: number, z: number): [number, number] {
  const sc = mini!.width / MINI_SPAN
  return [mini!.width / 2 + (x - player.x) * sc, mini!.height * 0.62 + (z - player.z) * sc]
}
function m2w(px: number, py: number) {
  const sc = mini!.width / MINI_SPAN
  return { x: player.x + (px - mini!.width / 2) / sc, z: player.z + (py - mini!.height * 0.62) / sc }
}

/** Mini-map colours from the 礦燈工坊 tokens, per theme. */
const MINI_DARK = { bg: '#0B0907', ground: '#14110E', road: '#2A241E', shop: '#4F483F', visited: '#EBC47A', kiosk: '#A59A88', me: '#F3E9D2', flame: '#EBC47A', label: '#A59A88' }
const MINI_DAY = { bg: '#D9D1BC', ground: '#E6DFCE', road: '#C4B9A0', shop: '#7A715F', visited: '#C98A2B', kiosk: '#4A433A', me: '#1F1C17', flame: '#C98A2B', label: '#4A433A' }

function drawMini() {
  if (!mini || !mctx) return
  const c = mctx
  const W = mini.width
  const H = mini.height
  const sc = W / MINI_SPAN
  const { bm, visited } = ui()
  const P = theme() === 'dark' ? MINI_DARK : MINI_DAY
  c.fillStyle = P.bg
  c.fillRect(0, 0, W, H)
  const x0 = player.x - MINI_SPAN / 2
  const z0 = player.z - MINI_SPAN * 0.62
  for (let gx = Math.floor(x0 / CELL); gx <= Math.ceil((x0 + MINI_SPAN) / CELL); gx++)
    for (let gz = Math.floor(z0 / CELL); gz <= Math.ceil((z0 + MINI_SPAN) / CELL); gz++) {
      if (!explored.has(gx + ',' + gz)) continue
      const [mx, my] = w2m(gx * CELL, gz * CELL)
      c.fillStyle = P.ground
      c.fillRect(Math.floor(mx), Math.floor(my), Math.ceil(CELL * sc) + 1, Math.ceil(CELL * sc) + 1)
    }
  c.strokeStyle = P.road
  c.lineWidth = 3
  c.beginPath()
  let first = true
  for (let s = Math.max(-4, -player.z - MINI_SPAN); s < Math.min(-player.z + MINI_SPAN, KNOWN_END + 90); s += 2) {
    const gx = Math.floor(pathX(s) / CELL)
    const gz = Math.floor(-s / CELL)
    if (!explored.has(gx + ',' + gz)) {
      first = true
      continue
    }
    const [mx, my] = w2m(pathX(s), -s)
    if (first) {
      c.moveTo(mx, my)
      first = false
    } else c.lineTo(mx, my)
  }
  c.stroke()
  for (const sh of shops) {
    const gx = Math.floor(sh.pos.x / CELL)
    const gz = Math.floor(sh.pos.z / CELL)
    const hi = !!bm && sh.th.doms.includes(bm)
    if (!explored.has(gx + ',' + gz) && !hi) continue
    const [x, y] = w2m(sh.pos.x, sh.pos.z)
    c.fillStyle = hi ? domOf(bm).color : P.shop
    c.fillRect(x - 3.5, y - 3.5, 7, 7)
    if (sh.th.books.some((b) => visited.includes(b.id))) {
      c.fillStyle = P.visited
      c.fillRect(x - 1.5, y - 1.5, 3, 3)
    }
  }
  for (const [k, kk] of Object.entries(kiosks)) {
    const [x, y] = w2m(kk.pos.x, kk.pos.z)
    c.fillStyle = k === 'catalog' ? P.kiosk : P.shop
    c.fillRect(x - 4, y - 3, 8, 6)
  }
  // The planned route (not just a straight line to the target).
  const route = navRoute()
  if (route.length) {
    const [px, py] = w2m(player.x, player.z)
    c.strokeStyle = P.me
    c.setLineDash([3, 3])
    c.lineWidth = 1.5
    c.beginPath()
    c.moveTo(px, py)
    for (const p of route) c.lineTo(...w2m(p.x, p.z))
    c.stroke()
    c.setLineDash([])
  }
  for (const l of hero.lanterns) {
    const [x, y] = w2m(l.x, l.z)
    c.fillStyle = P.flame
    c.fillRect(x - 2, y - 2, 4, 4)
  }
  const [px, py] = w2m(player.x, player.z)
  c.save()
  c.translate(px, py)
  c.rotate(-player.heading + Math.PI)
  c.fillStyle = P.me
  c.strokeStyle = P.bg
  c.lineWidth = 1.5
  c.beginPath()
  c.moveTo(0, -6)
  c.lineTo(4.5, 5)
  c.lineTo(-4.5, 5)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
  c.fillStyle = P.label
  c.font = '11px "Noto Sans TC", sans-serif'
  c.textAlign = 'center'
  c.fillText(T('↑ 未知', '↑ unknown'), W / 2, 13)
}

export function attachMinimap(el: HTMLCanvasElement | null) {
  mini = el
  mctx = el?.getContext('2d') ?? null
}

export function minimapClick(clientX: number, clientY: number) {
  if (!mini) return
  const r = mini.getBoundingClientRect()
  walkTo(m2w(((clientX - r.left) * mini.width) / r.width, ((clientY - r.top) * mini.height) / r.height))
}

/* ---------------- main loop ---------------- */

let last = performance.now()
const tmpV = new THREE.Vector3()

/** Fixed sun direction and its light-space axes (for texel snapping). */
const SUN_OFFSET = new THREE.Vector3(-18, 30, 12)
const SUN_FWD = SUN_OFFSET.clone().negate().normalize()
const SUN_RIGHT = new THREE.Vector3().crossVectors(SUN_FWD, new THREE.Vector3(0, 1, 0)).normalize()
const SUN_UP = new THREE.Vector3().crossVectors(SUN_RIGHT, SUN_FWD).normalize()

/* ---------------- opening fly-in ---------------- */

/** Entering the map: start far above the whole street and fly down to the character. */
const INTRO_CAM_DUR = 3.6
const introCam = { t: -1, wasChoosing: true, done: false }
const flyFrom = new THREE.Vector3()
const flyLook = new THREE.Vector3()
const lookV = new THREE.Vector3()
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)

function startIntroCam() {
  if (introCam.done) return
  introCam.done = true
  const mid = KNOWN_END * 0.5
  flyLook.set(pathX(mid), 0, -mid)
  flyFrom.set(flyLook.x + 70, 120, flyLook.z + 75)
  introCam.t = 0
}
/** A key press or tap skips the fly-in. */
function skipIntroCam() {
  if (introCam.t >= 0) introCam.t = INTRO_CAM_DUR
}

function step(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  player.t += dt
  const { overlay, tour } = ui()
  const choosing = overlay === 'intro'
  if (introCam.wasChoosing && !choosing) startIntroCam()
  introCam.wasChoosing = choosing

  // Commanded direction: keyboard (camera-relative) wins over navigation.
  let ix = 0
  let iz = 0
  hero.sprint = !overlay && !!(keys.ShiftLeft || keys.ShiftRight)
  if (!overlay) {
    if (keys.KeyW || keys.ArrowUp) iz -= 1
    if (keys.KeyS || keys.ArrowDown) iz += 1
    if (keys.KeyA || keys.ArrowLeft) ix -= 1
    if (keys.KeyD || keys.ArrowRight) ix += 1
  }
  let dx = 0
  let dz = 0
  if ((ix || iz || nav.target) && lounging()) endLounge()
  if (lounging()) {
    // On the sofa: stay put.
  } else if (ix || iz) {
    clearNav()
    if (tour.active) endTour()
    const sy = Math.sin(cam.yaw)
    const cy = Math.cos(cam.yaw)
    dx = ix * cy + iz * sy
    dz = -ix * sy + iz * cy
    const l = Math.hypot(dx, dz)
    dx /= l
    dz /= l
    // From the sensor-fusion chapter on, keyboard steering dodges obstacles by itself.
    if (player.mode >= 2) [dx, dz] = avoid(dx, dz)
  } else if (nav.target) {
    const d = navDirection()
    if (d?.arrived) {
      const open = nav.pendingOpen
      clearNav()
      if (open) openKiosk(open)
    } else if (d) {
      dx = d.dx
      dz = d.dz
    }
  }
  simulate(dt, dx, dz)

  const s = sOf(player.z)
  player.maxS = Math.max(player.maxS, s)
  ensureChunks(s)
  markExplored()
  const sp = Math.hypot(player.vx, player.vz)
  if (sp > 0.3) {
    const h = Math.atan2(player.vx, player.vz)
    const dh = ((h - player.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    player.heading += dh * Math.min(1, dt * 10)
  }
  // Chapter 1's wobble: the body sways while walking.
  const wob = player.mode === 0 ? Math.sin(player.t * 11) * 0.22 * Math.min(1, sp / 6.4) + Math.sin(player.t * 3.1) * 0.05 : 0
  const hx = tickHero(dt, sp)
  ped.visible = choosing
  ped.position.set(player.x, 0, player.z)
  player.group.position.set(player.x, hx.jumpY + (choosing ? 0.22 : 0), player.z)
  if (sp > 3 && hx.jumpY < 0.05 && Math.random() < 0.18)
    spawn('#D8C3A0', player.x - player.vx * 0.06, 0.12, player.z - player.vz * 0.06, Math.random() - 0.5, 0.5, Math.random() - 0.5, 0.45, 0.13)
  if (!ui().hintGone && player.maxS > 30) ui().set({ hintGone: true })
  player.group.rotation.y = player.heading + wob + hx.spin
  afterMove()
  if (player.body) player.body.rotation.z = player.mode === 0 ? wob * 0.4 : 0
  setChapter(chapterAtS(s))

  // Fog thickens as the known map runs out.
  const f = Math.max(0, Math.min(1, (s - KNOWN_END + 4) / 26))
  const fog = scene.fog as THREE.Fog
  fog.near = 55 - 50 * f
  fog.far = 120 - 92 * f
  nightK += ((theme() === 'dark' ? 1 : 0) - nightK) * Math.min(1, dt * 1.6)
  const nk = nightK
  dayCol.copy(SKY_KNOWN).lerp(SKY_FOG, f)
  fog.color.copy(NIGHT_SKY).lerp(NIGHT_FOG, f)
  fog.color.lerp(dayCol, 1 - nk)
  ;(scene.background as THREE.Color).copy(fog.color)
  hemi.intensity = ((0.52 - 0.12 * f) * (1 - nk) + 0.075 * nk) * LEGACY_LIGHT
  sun.intensity = ((0.5 - 0.3 * f) * (1 - nk) + 0.05 * nk) * LEGACY_LIGHT
  lantern.intensity = Math.max(1.6 * f, 2.4 * nk) * LEGACY_LIGHT
  lantern.distance = 16 + 6 * nk
  // Signs are unlit materials: dim them at night so only the lamps glow.
  const signK = 1 - 0.6 * nk
  for (const m of signMats) m.color.setScalar(signK)
  // The nearest shop's window glows while you stand near it.
  let shopNear: (typeof shops)[number] | null = null
  let shopD = 16
  for (const sh of shops) {
    const d = Math.hypot(player.x - sh.approach.x, player.z - sh.approach.z)
    if (d < shopD) {
      shopD = d
      shopNear = sh
    }
  }
  if (shopNear) {
    shopPos.set(shopNear.approach.x, 2.2, shopNear.approach.z).lerp(tmpV.set(shopNear.pos.x, 2.2, shopNear.pos.z), 0.35)
    shopLight.position.copy(shopPos)
  }
  shopLight.intensity = shopNear ? 3.2 * nk * Math.min(1, (16 - shopD) / 6) * LEGACY_LIGHT : 0
  lantern.position.set(player.x + Math.sin(player.heading) * 1.4, 2.4, player.z + Math.cos(player.heading) * 1.4)
  if (player.lamp) player.lamp.material = mat(f > 0.2 ? '#FFF2C4' : '#FFE7A8')
  // Snap the shadow camera to whole shadow-map texels so shadow edges don't shimmer as the walker moves.
  const tex = 72 / sun.shadow.mapSize.x
  const r = tmpV.set(player.x, 0, player.z)
  const u = r.dot(SUN_RIGHT)
  const v = r.dot(SUN_UP)
  const w = r.dot(SUN_FWD)
  r.copy(SUN_RIGHT).multiplyScalar(Math.round(u / tex) * tex).addScaledVector(SUN_UP, Math.round(v / tex) * tex).addScaledVector(SUN_FWD, w)
  sun.target.position.copy(r)
  sun.position.copy(r).add(SUN_OFFSET)

  // Nearest thing to interact with.
  let best: typeof near = null
  let bd = 3.2
  for (const sh of shops) {
    const d = Math.hypot(player.x - sh.approach.x, player.z - sh.approach.z)
    if (d < bd) {
      bd = d
      best = { kind: 'shop', id: sh.id }
    }
  }
  for (const k of ['catalog', 'contact'] as const) {
    const kk = kiosks[k]
    const d = Math.hypot(player.x - kk.approach.x, player.z - kk.approach.z)
    if (d < bd) {
      bd = d
      best = { kind: k, label: kk.label }
    }
  }
  near = best
  updatePrompt()

  // Camera.
  tmpV.set(
    player.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist,
    Math.sin(cam.pitch) * cam.dist,
    player.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist,
  )
  // A portrait phone at 45° sees only a sliver of the street; widen the view there (the select close-up keeps 45°).
  const fov = !choosing && camera.aspect < 0.8 ? 60 : 45
  if (camera.fov !== fov) {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  if (choosing) {
    // Select-screen close-up: in front of the character, slowly swaying.
    const a = player.heading + Math.sin(player.t * 0.35) * 0.3 + 0.25
    const tall = camera.aspect < 1
    const cd = tall ? 11.5 : 6.2 // on a phone the panel covers the lower half: pull back and aim low
    tmpV.set(player.x + Math.sin(a) * cd, tall ? 3.6 : 3.0, player.z + Math.cos(a) * cd)
    camera.position.lerp(tmpV, Math.min(1, dt * 5))
    // Landscape phone: the class panel takes the right half, so aim to the right and the character sits on the left.
    const side = !tall && window.innerHeight <= 500 ? 2.4 : 0
    camera.lookAt(player.x + Math.cos(a) * side, tall ? -0.7 : 0.85, player.z - Math.sin(a) * side)
    fill.intensity = (0.6 - 0.32 * nk) * LEGACY_LIGHT
  } else if (introCam.t >= 0 && introCam.t < INTRO_CAM_DUR) {
    introCam.t += dt
    const k = ease(Math.min(1, introCam.t / INTRO_CAM_DUR))
    camera.position.copy(flyFrom).lerp(tmpV, k)
    lookV.copy(flyLook).lerp(tmpV.set(player.x, 1.2, player.z - 2), k)
    camera.lookAt(lookV)
    // See the whole street from up there: push the fog out, then bring it back in.
    fog.near += (1 - k) * 260
    fog.far += (1 - k) * 320
    fill.intensity = 0.2 * LEGACY_LIGHT
  } else {
    introCam.t = -1
    camera.position.lerp(tmpV, Math.min(1, dt * 6))
    camera.lookAt(player.x, 1.2, player.z - 2)
    fill.intensity = 0.2 * LEGACY_LIGHT
  }
  fill.position.copy(camera.position)
  fill.target.position.set(player.x, 1, player.z)

  // Gates fade when they stand between the camera and the walker.
  for (const gt of gates) {
    const ax = player.x - camera.position.x
    const az = player.z - camera.position.z
    const L2 = ax * ax + az * az || 1
    const k = ((gt.x - camera.position.x) * ax + (gt.z - camera.position.z) * az) / L2
    const px = camera.position.x + ax * k - gt.x
    const pz = camera.position.z + az * k - gt.z
    const want = k > -0.15 && k < 1.05 && Math.hypot(px, pz) < 6 ? 0.16 : 1
    if (Math.abs(want - gt.op) > 0.01) {
      gt.op += (want - gt.op) * Math.min(1, dt * 8)
      gt.g.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh) (m.material as THREE.Material).opacity = gt.op
      })
    }
  }
  for (const sh of shops) if (sh.beacon.visible) sh.beacon.material.opacity = 0.25 + Math.sin(player.t * 3) * 0.1

  renderer.render(scene, camera)
  drawTags()
  drawMini()
  requestAnimationFrame(step)
}

/* ---------------- input ---------------- */

const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
const SPRINT_KEYS = ['ShiftLeft', 'ShiftRight']

function onKeyDown(e: KeyboardEvent) {
  const { overlay } = ui()
  const target = e.target as HTMLElement
  if (target?.matches?.('input, textarea')) return
  if (overlay === 'intro' && ['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(e.code)) {
    e.preventDefault()
    cycleHero(e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : 1)
    return
  }
  // Space on the select screen: explore freely as the character on the pedestal (even with a button focused).
  if (overlay === 'intro' && e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) freeRoam()
    return
  }
  if (e.code === 'Escape' && overlay && overlay !== 'intro') {
    closeOverlay()
    return
  }
  if (overlay) return
  if (MOVE_KEYS.includes(e.code)) {
    keys[e.code] = true
    e.preventDefault()
    skipIntroCam()
  }
  if (SPRINT_KEYS.includes(e.code)) keys[e.code] = true
  if (e.code === 'Space') {
    e.preventDefault()
    heroMove()
  }
  if (e.code === 'KeyE') interactNear()
}

function bindCanvas(cv: HTMLCanvasElement) {
  cv.tabIndex = 0
  cv.setAttribute('aria-label', T('3D 書店街，可用方向鍵移動', '3D Bookstreet; use the arrow keys to walk'))
  let drag: { x: number; y: number; moved: boolean; yaw: number; pitch: number } | null = null
  // Two-finger pinch zooms; while two fingers are down there is no drag and no tap.
  const touches = new Map<number, { x: number; y: number }>()
  let pinch: { d0: number; dist0: number } | null = null
  const spread = () => {
    const [a, b] = [...touches.values()]
    return Math.hypot(a.x - b.x, a.y - b.y) || 1
  }
  const lift = (e: PointerEvent) => {
    touches.delete(e.pointerId)
    if (touches.size < 2) pinch = null
  }
  cv.addEventListener('pointerdown', (e) => {
    skipIntroCam()
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (touches.size === 2) {
      pinch = { d0: spread(), dist0: cam.dist }
      drag = null
      return
    }
    drag = { x: e.clientX, y: e.clientY, moved: false, yaw: cam.yaw, pitch: cam.pitch }
    cv.setPointerCapture(e.pointerId)
  })
  cv.addEventListener('pointercancel', (e) => {
    lift(e)
    drag = null
    cv.classList.remove('dragging')
  })
  cv.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch && touches.size === 2) {
      cam.dist = Math.max(8, Math.min(36, (pinch.dist0 * pinch.d0) / spread()))
      return
    }
    if (!drag) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (Math.hypot(dx, dy) > 6) {
      drag.moved = true
      cv.classList.add('dragging')
    }
    if (drag.moved) {
      cam.yaw = drag.yaw - dx * 0.008
      cam.pitch = Math.max(0.3, Math.min(1.35, drag.pitch + dy * 0.006))
    }
  })
  cv.addEventListener('pointerup', (e) => {
    lift(e)
    cv.classList.remove('dragging')
    if (drag && !drag.moved && !ui().overlay) {
      // A tap: walk to the shop that was tapped, or to the spot on the ground.
      const r = cv.getBoundingClientRect()
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      const ray = new THREE.Raycaster()
      ray.setFromCamera(ndc, camera)
      const hit = ray.intersectObjects(
        shops.map((sh) => sh.group),
        true,
      )[0]
      const sh = hit && shops.find((x) => hit.object === x.group || x.group.getObjectById(hit.object.id))
      if (sh) walkTo(sh.approach, sh.id)
      else {
        const pt = new THREE.Vector3()
        if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt)) walkTo({ x: pt.x, z: pt.z })
      }
    }
    drag = null
  })
  cv.addEventListener(
    'wheel',
    (e) => {
      cam.dist = Math.max(8, Math.min(36, cam.dist + e.deltaY * 0.02))
      e.preventDefault()
    },
    { passive: false },
  )
}

/* ---------------- boot ---------------- */

let booted: Promise<void> | null = null

/** Attach the canvas to `container` and start the world (once; later calls just re-attach). */
export function mountEngine(container: HTMLElement) {
  container.appendChild(renderer.domElement)
  container.appendChild(tagsRoot)
  return (booted ??= boot())
}

async function boot() {
  try {
    await Promise.race([document.fonts.load('32px DotGothic16'), new Promise((r) => setTimeout(r, 1500))])
  } catch {
    /* fonts are a nicety */
  }
  buildWorld()
  player.x = pathX(0)
  player.z = 2
  player.heading = Math.PI
  ensureChunks(0)
  markExplored()
  resize()
  window.addEventListener('resize', resize)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', (e) => (keys[e.code] = false))
  window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false
  })
  bindCanvas(renderer.domElement)
  camera.position.set(player.x + Math.sin(cam.yaw) * cam.dist, 12, player.z + Math.cos(cam.yaw) * cam.dist)
  cyl(1.7, 1.9, 0.14, '#1F1C17', 0, 0, 0, ped, 20)
  cyl(1.55, 1.55, 0.1, '#D9D1BC', 0, 0.13, 0, ped, 20)
  cyl(1.2, 1.2, 0.02, '#C4B9A0', 0, 0.22, 0, ped, 20)

  initMusic()
  useUI.subscribe((s, prev) => {
    if (s.heroKey !== prev.heroKey) setMusicStyle(s.heroKey)
  })
  setHero(HEROES[0]?.key ?? 'book')
  setMusicStyle(hero.key)
  loadCharacters((key) => {
    if (key === hero.key) buildPlayer(player.level)
    if (characterReady() && !ui().modelsReady) ui().set({ modelsReady: true })
  })
  requestAnimationFrame((t) => {
    last = t
    step(t)
  })
  // Dev-only handle for poking at the world from the console or test scripts.
  if (import.meta.env.DEV) Object.assign(window, { __bookstreet: { player, nav, cam, shops, kiosks, ui: useUI, walkTo, scene, camera, THREE } })
}
