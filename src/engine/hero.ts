/** The four playable characters (one per interest) and their space-bar abilities. */
import * as THREE from 'three'
import { INTERESTS, domOf } from '../content'
import { HERO_DEF, NOTE_COLS, type HeroDef, type HeroKey } from '../content/constants'
import { useUI } from '../store'
import { brewNow, buildPlayer, characterReady, danceOffsets, poseProps, tickModel } from './character'
import { box, cyl, geo } from './gfx'
import { spawn, tickParts } from './particles'
import { hero, markExplored, player, scene } from './state'
import { shops } from './world'

/** Heroes in the order the interests are listed in the content. */
export const HEROES: HeroDef[] = INTERESTS.filter((it) => it.icon in HERO_DEF).map((it) => ({ key: it.icon, ...HERO_DEF[it.icon] }))
export const heroDef = (): HeroDef => HEROES.find((h) => h.key === hero.key) ?? { key: 'book', ...HERO_DEF.book }
export const heroLabel = (key: HeroKey) => INTERESTS.find((it) => it.icon === key)?.label ?? ''

const isChoosing = () => useUI.getState().overlay === 'intro'

export function setHero(key: HeroKey) {
  if (hero.lounge) {
    scene.remove(hero.lounge.sofa)
    hero.lounge = null
  }
  hero.key = key
  hero.fx = null
  hero.cdUntil = 0
  hero.boostUntil = 0
  hero.revealUntil = 0
  hero.jump = 0
  buildPlayer(player.level)
  useUI.getState().set({ heroKey: key, cooldown: 0 })
}

export function cycleHero(d: number) {
  const i = Math.max(0, HEROES.findIndex((x) => x.key === hero.key))
  setHero(HEROES[(i + d + HEROES.length) % HEROES.length].key)
}

const lanternGlowGeo = geo('ico.32', () => new THREE.IcosahedronGeometry(0.32, 0))
const lanternHaloGeo = geo('halo', () => new THREE.CircleGeometry(2.6, 20))
const lanternGlowMat = new THREE.MeshBasicMaterial({ color: '#FFE08A', fog: false })
const lanternHaloMat = new THREE.MeshBasicMaterial({ color: '#FFE08A', transparent: true, opacity: 0.22, fog: false, depthWrite: false })

/** Maker ability: leave a lamp behind as a waypoint (visible in fog and on the mini-map). */
function placeLantern() {
  const x = player.x + Math.sin(player.heading + 1.2) * 1.6
  const z = player.z + Math.cos(player.heading + 1.2) * 1.6
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  scene.add(g)
  cyl(0.07, 0.11, 1.5, '#6E4426', 0, 0, 0, g, 6)
  const glow = new THREE.Mesh(lanternGlowGeo, lanternGlowMat)
  glow.position.set(0, 1.75, 0)
  g.add(glow)
  const halo = new THREE.Mesh(lanternHaloGeo, lanternHaloMat)
  halo.rotation.x = -Math.PI / 2
  halo.position.y = 0.08
  g.add(halo)
  hero.lanterns.push({ g, x, z })
  if (hero.lanterns.length > 40) scene.remove(hero.lanterns.shift()!.g)
  for (let i = 0; i < 8; i++)
    spawn(i % 2 ? '#FFE08A' : '#F2B33D', x, 1.6, z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 3, 0.6, 0.14)
  markExplored(x, z, 3)
}

/* ---------------- reader: lazy sofa bed ---------------- */

const LOUNGE_FOR = 5
const SOFA = '#EFE6D6'
const SOFA_SHADE = '#DCCFBA'
const PILLOW = '#F5EEE2'

/** A low, puffy floor sofa bed: rolled arms and back, tufted seat, two pillows. Front is +z. */
function buildSofa() {
  const g = new THREE.Group()
  const inner = new THREE.Group()
  g.add(inner)
  box(2.3, 0.12, 2.3, SOFA_SHADE, 0, 0, 0.05, inner) // plinth
  box(2.2, 0.36, 2.2, SOFA, 0, 0.1, 0.1, inner) // seat cushion
  for (const x of [-0.37, 0.37]) box(0.03, 0.02, 2.1, SOFA_SHADE, x, 0.46, 0.1, inner) // tufting
  for (const z of [-0.45, 0.2, 0.75]) box(2.1, 0.02, 0.03, SOFA_SHADE, 0, 0.46, z, inner)
  for (const x of [-1.25, 1.25]) {
    const arm = cyl(0.32, 0.32, 2.5, SOFA, 0, 0, 0, inner, 14)
    arm.rotation.x = Math.PI / 2
    arm.position.set(x, 0.42, 0)
  }
  const back = box(2.6, 0.95, 0.5, SOFA, 0, 0, 0, inner)
  back.position.set(0, 0.65, -1.15)
  back.rotation.x = -0.32
  const roll = cyl(0.3, 0.3, 2.9, SOFA, 0, 0, 0, inner, 14)
  roll.rotation.z = Math.PI / 2
  roll.position.set(0, 1.12, -1.33)
  for (const x of [-0.52, 0.52]) {
    const p = box(0.95, 0.5, 0.2, PILLOW, 0, 0, 0, inner)
    p.position.set(x, 0.62, -0.84)
    p.rotation.x = -0.45
  }
  return g
}

function startLounge() {
  const sofa = buildSofa()
  sofa.position.set(player.x, 0, player.z)
  sofa.rotation.y = player.heading
  sofa.scale.setScalar(0.001)
  scene.add(sofa)
  hero.lounge = { t0: player.t, until: player.t + LOUNGE_FOR, sofa }
}

/** True while the reader is on the sofa (moving gets up). */
export const lounging = () => !!hero.lounge && player.t < hero.lounge.until

/** Get up early (a move key or a tap); the sofa folds away. */
export function endLounge() {
  if (hero.lounge) hero.lounge.until = Math.min(hero.lounge.until, player.t)
}

const sm = (x: number) => {
  const k = Math.max(0, Math.min(1, x))
  return k * k * (3 - 2 * k)
}

function tickLounge() {
  const L = hero.lounge
  const body = player.body
  if (!L) return
  const t = player.t
  const a = t - L.t0
  const out = t - L.until
  // Sofa: pops out with a little overshoot, folds away when getting up.
  const pop = a < 0.4 ? sm(a / 0.4) * (1 + 0.12 * Math.sin(Math.min(1, a / 0.4) * Math.PI)) : 1
  const fold = out > 0 ? 1 - sm(out / 0.3) : 1
  L.sofa.scale.setScalar(Math.max(0.001, Math.min(pop, fold)))
  // Reader: leans back onto it, reading with the book held up.
  const r = sm((a - 0.25) / 0.5) * (out > 0 ? 1 - sm(out / 0.25) : 1)
  if (body) {
    body.rotation.x = -1.3 * r
    body.position.set(0, 0.5 * r, 0.9 * r)
  }
  if (out > 0.3) {
    scene.remove(L.sofa)
    hero.lounge = null
    if (body) {
      body.rotation.x = 0
      body.position.set(0, 0, 0)
    }
  }
}

export function heroMove() {
  if (useUI.getState().overlay || player.t < hero.cdUntil) return
  const d = heroDef()
  hero.cdUntil = player.t + d.cd
  hero.fx = { type: hero.key, t: 0 }
  const fx = Math.sin(player.heading)
  const fz = Math.cos(player.heading)
  if (hero.key === 'book') {
    startLounge()
    hero.revealUntil = player.t + 6
    markExplored(player.x, player.z, 11)
    for (let i = 0; i < 10; i++)
      spawn('#F4EBDD', player.x + fx, 1.6, player.z + fz, (Math.random() - 0.5) * 5, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 5, 1.1, 0.28)
  }
  if (hero.key === 'coffee') {
    hero.boostUntil = player.t + 4
    brewNow(player.t + 1.6)
  }
  if (hero.key === 'dance') {
    hero.jump = 1
    for (const sh of shops) if (Math.hypot(player.x - sh.pos.x, player.z - sh.pos.z) < 11) sh.cheer = player.t + 2.2
  }
  if (hero.key === 'gear') placeLantern()
}

/** Per-frame character update. Returns the vertical hop and extra yaw to apply to the whole figure. */
export function tickHero(dt: number, sp: number) {
  tickParts(dt)
  const t = player.t
  let jumpY = 0
  let spin = 0
  if (hero.fx) {
    hero.fx.t += dt
    if (hero.fx.t > 1.1) hero.fx = null
  }
  if (hero.key === 'dance' && hero.jump > 0) {
    hero.jump -= dt
    const k = 1 - Math.max(0, hero.jump)
    jumpY = Math.sin(k * Math.PI) * (isChoosing() ? 0.7 : 1.7)
    spin = k * Math.PI * 2
    if (Math.random() < 0.5)
      spawn(NOTE_COLS[Math.floor(Math.random() * 5)], player.x, 1 + jumpY, player.z, (Math.random() - 0.5) * 4, 2, (Math.random() - 0.5) * 4, 0.7, 0.2)
  }
  if (hero.key === 'coffee') {
    const boosting = t < hero.boostUntil
    if (Math.random() < (boosting ? 0.6 : 0.05))
      spawn(
        boosting ? '#FFFFFF' : '#E8E0D6',
        player.x + Math.sin(player.heading + 0.5) * 0.9 - (boosting ? player.vx * 0.12 : 0),
        boosting ? 0.5 : 1.7,
        player.z + Math.cos(player.heading + 0.5) * 0.9 - (boosting ? player.vz * 0.12 : 0),
        0,
        boosting ? 0.6 : 0.9,
        0,
        boosting ? 0.5 : 1.1,
        boosting ? 0.26 : 0.14,
      )
  }
  if (hero.key === 'gear' && hero.fx && hero.fx.t < 0.5) spin = Math.sin(hero.fx.t * 30) * 0.15
  if (hero.key === 'book' && t < hero.revealUntil && Math.random() < 0.08)
    spawn('#F4EBDD', player.x + (Math.random() - 0.5) * 2, 2.4, player.z + (Math.random() - 0.5) * 2, 0, 0.8, 0, 0.9, 0.16)

  tickLounge()

  const bm = useUI.getState().bm
  for (const sh of shops) {
    if (sh.cheer > t) {
      sh.group.position.y = Math.abs(Math.sin(t * 9)) * 0.18
      sh.beacon.visible = true
      sh.beacon.material.color.set(NOTE_COLS[Math.floor(t * 6) % 5])
    } else if (sh.cheer) {
      sh.cheer = 0
      sh.group.position.y = 0
      refreshBeacon(sh, bm)
    }
  }

  // Each character keeps doing its thing: always on the select screen, in the world after standing still a moment.
  hero.idleT = sp < 0.3 ? hero.idleT + dt : 0
  if (characterReady()) {
    tickModel(dt, sp)
    if (hero.key === 'dance' && hero.jump <= 0) {
      if (sp <= 1) {
        const o = danceOffsets()
        jumpY = o.dY
        spin = o.dYaw
      } else {
        spin = 0
        jumpY = Math.abs(Math.sin(t * 7)) * 0.12
      }
    }
  }
  hero.orbit.forEach((n, i) => {
    const a = t * 2.2 + (i * Math.PI * 2) / hero.orbit.length
    n.position.set(Math.cos(a) * 0.95, 2.75 + Math.sin(t * 4 + i) * 0.12, Math.sin(a) * 0.95)
    n.rotation.y = -a
  })
  if (hero.drone) {
    hero.drone.position.set(-1.25, 2.5 + Math.sin(t * 2.4) * 0.14 - jumpY, 0.5 + Math.sin(t * 1.3) * 0.15)
    hero.drone.rotation.z = Math.sin(t * 1.7) * 0.08
    for (const r of hero.rotors) r.rotation.y = t * 30
  }
  const left = Math.max(0, Math.ceil(hero.cdUntil - t - 0.05))
  if (left !== useUI.getState().cooldown) useUI.getState().set({ cooldown: left })
  return { jumpY, spin }
}

export function afterMove() {
  if (characterReady()) poseProps()
}

/** Light a shop's beam when it matches the active skill bookmark. */
export function refreshBeacon(sh: (typeof shops)[number], bm: string | null) {
  const on = !!bm && sh.th.doms.includes(bm)
  sh.beacon.visible = on
  if (on) sh.beacon.material.color.set(domOf(bm).color)
}
