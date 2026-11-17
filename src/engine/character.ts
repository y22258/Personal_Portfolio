/**
 * Rigged character (Kenney "Mini Characters", CC0). One person, four outfits — one per interest.
 * The GLB supplies idle / walk / sprint / holding clips; signature moves are layered on top by
 * turning bones directly, and props (book, kettle, breadboard…) are primitives re-placed every
 * frame at anchors measured on the skeleton, because the rig has no hand bones.
 */
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { HeroKey } from '../content/constants'
import { NOTE_COLS } from '../content/constants'
import { useUI } from '../store'
import { musicBeatTime } from '../audio/music'
import { box, cyl, disposeOwned, mat } from './gfx'
import { spawn } from './particles'
import { hero, player } from './state'

type Bones = Record<string, THREE.Bone>

interface Rig {
  model: THREE.Group
  mixer: THREE.AnimationMixer
  acts: Record<string, THREE.AnimationAction>
  bones: Bones
  rest: Record<string, THREE.Quaternion>
  anchors: Record<string, THREE.Vector3>
  side: { right: number; left: number }
  head: { size: THREE.Vector3; c: THREE.Vector3 }
  torso: THREE.Box3
}

interface Prop {
  obj: THREE.Object3D
  bones: string[]
  off: THREE.Vector3
}

/** The rig currently worn plus its per-build props. */
const KM = {
  rig: null as Rig | null,
  props: [] as Prop[],
  wWalk: 0,
  wRun: 0,
  hold: null as string | null,
  dY: 0,
  dYaw: 0,
  book: null as { grp: THREE.Object3D; page: THREE.Group } | null,
  brew: null as {
    kettle: THREE.Object3D
    server: THREE.Object3D
    fill: THREE.Mesh
    stream: THREE.Mesh
    until: number
    k: number
  } | null,
  solder: null as {
    board: THREE.Object3D
    iron: THREE.Object3D
    hot: THREE.Mesh
    k: number
    spot: THREE.Vector3
    next: number
    tgt: THREE.Vector3
  } | null,
}

const RIGS: Partial<Record<HeroKey, Rig>> = {}

export const characterReady = () => !!KM.rig
export const brewNow = (until: number) => {
  if (KM.brew) KM.brew.until = until
}
export const danceOffsets = () => ({ dY: KM.dY, dYaw: KM.dYaw })

const isChoosing = () => useUI.getState().overlay === 'intro'
/** Signature motion plays on the select screen, and in the world after standing still for 2 s. */
const performing = () => isChoosing() || hero.idleT > 2

/* ---------------- loading ---------------- */

export function loadCharacters(onEach: (key: HeroKey) => void) {
  const loader = new GLTFLoader()
  const base = import.meta.env.BASE_URL + 'models/'
  ;(['book', 'coffee', 'dance', 'gear'] as HeroKey[]).forEach((key) => {
    loader.load(
      base + key + '.glb',
      (g) => {
        try {
          const rig = setupRig(g.scene, g.animations)
          if (rig) RIGS[key] = rig
          onEach(key)
        } catch (e) {
          console.error('character model', key, e)
        }
      },
      undefined,
      (e) => console.error('character model', key, e),
    )
  })
}

function setupRig(m: THREE.Group, clips: THREE.AnimationClip[]): Rig | null {
  const bones: Bones = {}
  m.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (mesh.isMesh) {
      mesh.castShadow = true
      mesh.frustumCulled = false
      const mt = mesh.material as THREE.MeshStandardMaterial
      if (mt) {
        mt.metalness = 0
        mt.roughness = 1
        if (mt.map) {
          // Match the flat colours of the primitive props (DESIGN.md §10).
          mt.map.colorSpace = THREE.NoColorSpace
          mt.map.magFilter = THREE.NearestFilter
          mt.map.needsUpdate = true
        }
        mt.needsUpdate = true
      }
    }
    if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone
  })
  const b3 = new THREE.Box3().setFromObject(m)
  const s = 2.35 / (b3.max.y - b3.min.y)
  m.scale.setScalar(s)
  m.position.y = -b3.min.y * s
  m.updateMatrixWorld(true)

  // Per-bone bounding boxes in the bind pose (the model sits at the origin, so world == body space).
  const bb: Record<string, THREE.Box3> = {}
  const v = new THREE.Vector3()
  m.traverse((o) => {
    const sk = o as THREE.SkinnedMesh
    if (!sk.isSkinnedMesh) return
    const pos = sk.geometry.attributes.position
    const si = sk.geometry.attributes.skinIndex
    const sw = sk.geometry.attributes.skinWeight
    for (let i = 0; i < pos.count; i++) {
      let best = 0
      let bw = -1
      const ws = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)]
      const js = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)]
      for (let k = 0; k < 4; k++)
        if (ws[k] > bw) {
          bw = ws[k]
          best = js[k]
        }
      const bone = sk.skeleton.bones[best]
      if (!bone) continue
      v.fromBufferAttribute(pos, i).applyMatrix4(sk.matrixWorld)
      ;(bb[bone.name] ??= new THREE.Box3()).expandByPoint(v)
    }
  })

  const anchors: Record<string, THREE.Vector3> = {}
  const side = { right: 1, left: -1 }
  const c = new THREE.Vector3()
  for (const n of ['arm-right', 'arm-left'] as const) {
    const box3 = bb[n]
    const bone = bones[n]
    if (!box3 || !bone) continue
    box3.getCenter(c)
    // The hand is the end of the arm farthest from the body.
    const tip = new THREE.Vector3(Math.abs(box3.min.x) > Math.abs(box3.max.x) ? box3.min.x : box3.max.x, c.y, c.z)
    anchors[n] = bone.worldToLocal(tip)
    side[n === 'arm-right' ? 'right' : 'left'] = Math.sign(c.x) || (n === 'arm-right' ? 1 : -1)
  }
  const hb = bb['head']
  const hbone = bones['head']
  if (!hb || !hbone || !anchors['arm-right'] || !anchors['arm-left']) return null
  hb.getCenter(c)
  const head = { size: hb.getSize(new THREE.Vector3()), c: hbone.worldToLocal(c.clone()) }
  const torso = (bb['torso'] ?? b3).clone()
  if (bones['torso']) {
    torso.getCenter(c)
    anchors['torso'] = bones['torso'].worldToLocal(c.clone())
  }
  const rest: Record<string, THREE.Quaternion> = {}
  for (const n of ['arm-right', 'arm-left', 'leg-right', 'leg-left', 'torso', 'head', 'root'])
    if (bones[n]) rest[n] = bones[n].quaternion.clone()

  const mixer = new THREE.AnimationMixer(m)
  const acts: Record<string, THREE.AnimationAction> = {}
  for (const cl of clips) acts[cl.name] = mixer.clipAction(cl)
  if (!acts.idle || !acts.walk) return null
  return { model: m, mixer, acts, bones, rest, anchors, side, head, torso }
}

/* ---------------- building the outfit ---------------- */

let tubes: THREE.Group | null = null

function kProp(obj: THREE.Object3D, bones: string[], off = new THREE.Vector3()) {
  player.body!.add(obj)
  KM.props.push({ obj, bones, off })
  return obj
}

/** (Re)dress the character for the current hero and chapter level. Returns false if its model isn't loaded yet. */
export function buildPlayer(level: number): boolean {
  const rig = RIGS[hero.key]
  const g = player.group
  // Tear down the previous outfit; the GLB itself is reused, its props are freed.
  if (player.body) {
    if (KM.rig) player.body.remove(KM.rig.model)
    disposeOwned(player.body)
  }
  if (hero.drone) disposeOwned(hero.drone)
  while (g.children.length) g.remove(g.children[0])
  if (tubes) tubes = null

  KM.rig = rig ?? null
  player.body = null
  player.lamp = null
  hero.orbit = []
  hero.drone = null
  hero.rotors = []
  KM.props = []
  KM.book = null
  KM.brew = null
  KM.solder = null
  if (!rig) return false

  const body = new THREE.Group()
  g.add(body)
  player.body = body
  body.add(rig.model)
  const T = rig.torso
  const H = rig.head.size
  const k = hero.key

  // Backpack on the torso; grows with the chapter, one more book on top per chapter.
  const pk = [
    [0.5, 0.4, 0.28],
    [0.7, 0.6, 0.36],
    [0.85, 0.8, 0.46],
    [0.95, 1.0, 0.56],
  ][level - 1]
  const by = T.min.y + 0.02
  const bz = T.min.z - pk[2] / 2
  box(pk[0], pk[1], pk[2], '#C8553D', 0, by, bz, body)
  box(pk[0] + 0.04, 0.1, pk[2] + 0.04, '#F2B33D', 0, by + pk[1] * 0.55, bz, body)
  const cols = ['#3E7CB1', '#E8B64C', '#5A9E6F', '#9B6BB0']
  for (let i = 0; i < level; i++) box(0.14, 0.28 + (i % 2) * 0.07, 0.24, cols[i], -0.26 + i * 0.17, by + pk[1], bz, body)
  if (level >= 3) {
    box(0.05, 0.8, 0.05, '#2B1D2E', pk[0] / 2, by + pk[1] - 0.2, bz, body)
    player.lamp = box(0.22, 0.22, 0.22, '#FFE7A8', pk[0] / 2, by + pk[1] + 0.6, bz, body)
  }

  if (k === 'book') {
    // One open book in both hands: two halves in a shallow V, text lines, and a page that turns.
    const bk = new THREE.Group()
    const cover = ['#C8553D', '#3E7CB1', '#5A9E6F', '#9B6BB0'][level - 1]
    box(0.06, 0.05, 0.5, cover, 0, -0.03, 0, bk)
    for (const sd of [1, -1]) {
      const h = new THREE.Group()
      h.rotation.z = sd * 0.2
      bk.add(h)
      box(0.38, 0.03, 0.52, cover, sd * 0.19, -0.03, 0, h)
      box(0.35, 0.05, 0.47, '#F4EBDD', sd * 0.185, 0, 0, h)
      for (let i = 0; i < 5; i++) box(i === 4 ? 0.14 : 0.25, 0.006, 0.022, '#8E7F73', sd * (i === 4 ? 0.13 : 0.185), 0.05, 0.17 - i * 0.075, h)
    }
    const pv = new THREE.Group()
    bk.add(pv)
    box(0.34, 0.008, 0.46, '#FFF8EC', 0.17, 0.055, 0, pv).castShadow = false
    pv.rotation.z = 0.2
    bk.scale.setScalar(1.3)
    KM.book = { grp: kProp(bk, ['arm-right', 'arm-left'], new THREE.Vector3(0, 0.2, 0.26)), page: pv }
  }

  if (k === 'coffee') {
    const ts = T.getSize(new THREE.Vector3())
    const khaki = '#C9B27C'
    const strap = '#8E7A4E'
    if (rig.anchors['torso']) {
      // Khaki apron: bib, skirt, neck strap, waist tie and a pocket; follows the torso bone.
      const ap = new THREE.Group()
      const fz = ts.z / 2 + 0.09
      box(ts.x * 0.6, ts.y * 0.62, 0.05, khaki, 0, -ts.y * 0.2, fz, ap)
      box(ts.x * 0.86, ts.y * 0.75, 0.05, khaki, 0, -ts.y * 0.92, fz + 0.01, ap)
      box(ts.x + 0.08, 0.07, ts.z + 0.1, strap, 0, -ts.y * 0.22, 0, ap)
      box(0.06, ts.y * 0.3, 0.05, strap, ts.x * 0.24, ts.y * 0.38, fz - 0.02, ap)
      box(0.06, ts.y * 0.3, 0.05, strap, -ts.x * 0.24, ts.y * 0.38, fz - 0.02, ap)
      box(ts.x * 0.34, ts.y * 0.24, 0.03, strap, 0, -ts.y * 0.6, fz + 0.04, ap)
      ap.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh) {
          const c = (m.material as THREE.MeshLambertMaterial).color.clone()
          m.material = new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.38 })
        }
      })
      kProp(ap, ['torso'])
    }
    const steel = new THREE.MeshLambertMaterial({ color: '#C9D2DC', flatShading: true })
    const glass = new THREE.MeshLambertMaterial({ color: '#DDEBF0', transparent: true, opacity: 0.45 })
    // Gooseneck kettle; the spout points along local +x and is mirrored toward the dripper each frame.
    const kettle = new THREE.Group()
    cyl(0.13, 0.17, 0.2, null, 0, 0, 0, kettle, 10, steel)
    cyl(0.09, 0.12, 0.04, '#2B1D2E', 0, 0.2, 0, kettle, 8)
    cyl(0.03, 0.03, 0.05, '#2B1D2E', 0, 0.24, 0, kettle, 6)
    box(0.26, 0.03, 0.03, '#C9D2DC', 0.24, 0.04, 0, kettle).rotation.z = 0.5
    box(0.14, 0.03, 0.03, '#C9D2DC', 0.4, 0.14, 0, kettle).rotation.z = -0.3
    box(0.04, 0.22, 0.04, '#2B1D2E', -0.2, 0.02, 0, kettle)
    box(0.1, 0.04, 0.04, '#2B1D2E', -0.15, 0.2, 0, kettle)
    // Glass server with a dripper on top; the coffee level rises while pouring.
    const server = new THREE.Group()
    cyl(0.15, 0.13, 0.22, null, 0, 0, 0, server, 10, glass)
    const fillM = cyl(0.12, 0.11, 0.18, '#5A3320', 0, 0.01, 0, server, 10)
    fillM.castShadow = false
    // Scaled every frame, so it can't share the cached cylinder with anything else.
    fillM.geometry = fillM.geometry.clone()
    cyl(0.2, 0.07, 0.17, '#F4EBDD', 0, 0.23, 0, server, 10)
    cyl(0.21, 0.21, 0.02, '#8E7A4E', 0, 0.4, 0, server, 10)
    const stream = box(0.025, 1, 0.025, '#6B3F26', 0, 0, 0, body)
    stream.castShadow = false
    stream.visible = false
    KM.brew = {
      kettle: kProp(kettle, ['arm-right'], new THREE.Vector3(0, 0.02, 0.05)),
      server: kProp(server, ['arm-left'], new THREE.Vector3(0, -0.06, 0.05)),
      fill: fillM,
      stream,
      until: 0,
      k: 0,
    }
    // More coffee gear hangs on the pack every chapter.
    if (level >= 2) box(0.2, 0.32, 0.2, '#8B93A3', -pk[0] / 2 - 0.1, by + 0.1, bz, body)
    if (level >= 3) {
      box(0.26, 0.2, 0.26, '#4A2E22', pk[0] / 2 + 0.13, by + 0.3, bz + 0.05, body)
      box(0.18, 0.1, 0.18, '#F4EBDD', pk[0] / 2 + 0.13, by + 0.5, bz + 0.05, body)
    }
    if (level >= 4) box(0.3, 0.3, 0.12, '#6E4426', 0, by + 0.2, bz - pk[2] / 2 - 0.06, body)
  }

  if (k === 'dance') {
    const hp = new THREE.Group()
    box(H.x * 0.9, 0.1, 0.18, '#2B1D2E', 0, H.y * 0.47, 0, hp)
    for (const sd of [1, -1]) {
      const e = cyl(H.y * 0.24, H.y * 0.24, 0.16, '#F2B33D', sd * H.x * 0.43, -H.y * 0.08, 0, hp, 10)
      e.rotation.z = Math.PI / 2
      e.position.y = H.y * 0.08
      const e2 = cyl(H.y * 0.14, H.y * 0.14, 0.2, '#2B1D2E', sd * H.x * 0.43, 0, 0, hp, 8)
      e2.rotation.z = Math.PI / 2
      e2.position.y = H.y * 0.08
    }
    kProp(hp, ['head'])
    for (let i = 0; i < level; i++) {
      const n = new THREE.Group()
      box(0.2, 0.16, 0.08, NOTE_COLS[i], 0, 0, 0, n)
      box(0.05, 0.36, 0.05, '#2B1D2E', 0.08, 0.1, 0, n)
      body.add(n)
      hero.orbit.push(n)
    }
  }

  if (k === 'gear') {
    // Breadboard: rails, hole rows, parts, and a tidy ribbon of jumper wires.
    const bd = new THREE.Group()
    const W = 0.74
    const D = 0.48
    box(W, 0.05, D, '#F1ECE0', 0, 0, 0, bd)
    box(W - 0.04, 0.006, 0.02, '#D94F3D', 0, 0.05, D / 2 - 0.04, bd)
    box(W - 0.04, 0.006, 0.02, '#3E7CB1', 0, 0.05, D / 2 - 0.075, bd)
    box(W - 0.04, 0.006, 0.02, '#D94F3D', 0, 0.05, -D / 2 + 0.04, bd)
    box(W - 0.04, 0.006, 0.02, '#3E7CB1', 0, 0.05, -D / 2 + 0.075, bd)
    box(W - 0.04, 0.006, 0.03, '#CFC8B8', 0, 0.05, 0, bd)
    for (let i = 0; i < 12; i++) for (const z of [-0.11, 0.11]) box(0.012, 0.004, 0.14, '#B9B1A0', -W / 2 + 0.06 + (i * (W - 0.12)) / 11, 0.05, z, bd)
    box(0.2, 0.05, 0.1, '#2B1D2E', -0.12, 0.05, 0, bd)
    box(0.05, 0.07, 0.05, '#D94F3D', 0.2, 0.05, 0.1, bd)
    box(0.05, 0.07, 0.05, '#5A9E6F', 0.27, 0.05, 0.1, bd)
    box(0.09, 0.04, 0.04, '#E8B64C', 0.12, 0.05, -0.1, bd)
    const wc = ['#D94F3D', '#E8752B', '#F2B33D', '#5A9E6F', '#3E7CB1', '#9B6BB0', '#F4EBDD', '#2B1D2E']
    tubes = new THREE.Group()
    bd.add(tubes)
    const wire = (ax: number, az: number, bx: number, bz2: number, h: number, col: string) => {
      const a = new THREE.Vector3(ax, 0.05, az)
      const b = new THREE.Vector3(bx, 0.05, bz2)
      const mid = a.clone().add(b).multiplyScalar(0.5)
      mid.y = h
      tubes!.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 8, 0.013, 5, false), mat(col)))
    }
    for (let i = 0; i < 8; i++) {
      const x = 0.04 + i * 0.04
      wire(x, -0.13, x, 0.13, 0.3 + i * 0.012, wc[i])
    }
    for (let i = 0; i < 4; i++) {
      const x = -0.3 + i * 0.05
      wire(x, D / 2 - 0.04 - (i % 2) * 0.035, x, 0.1, 0.13, i % 2 ? '#3E7CB1' : '#D94F3D')
    }
    for (let i = 0; i < 3; i++) {
      const x = -0.2 + i * 0.07
      wire(x, -D / 2 + 0.04, x, -0.1, 0.13, wc[2 + i])
    }
    bd.rotation.x = 0.5
    bd.scale.setScalar(1.3)
    // Soldering iron; the group's origin is the tip, the handle runs up along +y.
    const iron = new THREE.Group()
    cyl(0.008, 0.02, 0.16, '#C9D2DC', 0, 0, 0, iron, 6)
    cyl(0.03, 0.03, 0.1, '#8B93A3', 0, 0.16, 0, iron, 8)
    cyl(0.045, 0.04, 0.36, '#3E7CB1', 0, 0.26, 0, iron, 8)
    cyl(0.05, 0.05, 0.04, '#F2B33D', 0, 0.26, 0, iron, 8)
    const hot: THREE.Mesh = box(0.03, 0.04, 0.03, '#FF9A3D', 0, 0, 0, iron)
    hot.material = new THREE.MeshBasicMaterial({ color: '#FF9A3D' }) // glows: unlit
    KM.solder = {
      board: kProp(bd, ['arm-right', 'arm-left'], new THREE.Vector3(0, 0.02, 0.34)),
      iron: kProp(iron, ['arm-right'], new THREE.Vector3(0, -0.3, 0.1)),
      hot,
      k: 0,
      spot: new THREE.Vector3(),
      next: 0,
      tgt: new THREE.Vector3(),
    }
    // A little drone he built follows along and gets more complete every chapter.
    const d = new THREE.Group()
    g.add(d)
    hero.drone = d
    box(0.5, 0.16, 0.5, '#2B1D2E', 0, 0, 0, d)
    // Quad-X: the arms sit at 45° to the direction of travel (+z is forward), with spinning props from the start.
    const arms = new THREE.Group()
    arms.rotation.y = Math.PI / 4
    d.add(arms)
    box(1.2, 0.06, 0.1, '#5E6B7A', 0, 0.05, 0, arms)
    box(0.1, 0.06, 1.2, '#5E6B7A', 0, 0.05, 0, arms)
    for (const [x, z] of [
      [0.6, 0],
      [-0.6, 0],
      [0, 0.6],
      [0, -0.6],
    ]) {
      cyl(0.07, 0.07, 0.1, '#2B1D2E', x, 0.06, z, arms, 8)
      hero.rotors.push(box(0.5, 0.03, 0.08, '#C9D2DC', x, 0.16, z, arms))
    }
    // Nose marker, so the X is clearly flying forward.
    box(0.12, 0.06, 0.08, '#F2B33D', 0, 0.05, 0.27, d)
    if (level >= 3) box(0.2, 0.18, 0.2, '#3E7CB1', 0, -0.18, 0.2, d)
    if (level >= 4) box(0.14, 0.14, 0.14, '#FFE08A', 0, -0.16, -0.2, d)
  }

  KM.hold = k === 'dance' ? null : 'holding-both'
  rig.mixer.stopAllAction()
  KM.wWalk = 0
  KM.wRun = 0
  for (const n of ['idle', 'walk', 'sprint']) {
    const a = rig.acts[n]
    if (a) {
      a.reset()
      a.setEffectiveWeight(n === 'idle' ? 1 : 0)
      a.play()
    }
  }
  for (const n of ['holding-both', 'holding-right', 'interact-right', 'crouch']) {
    const a = rig.acts[n]
    if (a) {
      a.reset()
      a.setEffectiveWeight(0)
      a.play()
    }
  }
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true
  })
  return true
}

/* ---------------- posing ---------------- */

const aQ = new THREE.Quaternion()
const aQ2 = new THREE.Quaternion()
const aQ3 = new THREE.Quaternion()
const aO = new THREE.Vector3()
const aC = new THREE.Vector3()
const aT = new THREE.Vector3()
const aI = new THREE.Quaternion()

/** Turn one arm so its hand points at a body-space point (isPoint) or along a body-space direction. w blends from the clip pose. */
function aimArm(n: string, x: number, y: number, z: number, isPoint: boolean, w: number) {
  const rig = KM.rig!
  const b = rig.bones[n]
  const a = rig.anchors[n]
  if (!b || !a || w <= 0.001 || !b.parent) return
  b.updateWorldMatrix(true, false)
  b.getWorldPosition(aO)
  aC.copy(a)
  b.localToWorld(aC)
  aC.sub(aO).normalize()
  aT.set(x, y, z)
  if (isPoint) {
    player.body!.localToWorld(aT)
    aT.sub(aO)
  } else aT.transformDirection(player.body!.matrixWorld)
  aT.normalize()
  aQ.setFromUnitVectors(aC, aT)
  aI.set(0, 0, 0, 1)
  aI.slerp(aQ, Math.min(1, w))
  b.getWorldQuaternion(aQ2)
  b.parent.getWorldQuaternion(aQ3)
  b.quaternion.copy(aQ3.invert().multiply(aI).multiply(aQ2))
}

/* Locking: an 8-count loop of twirl / lock / point / lock ... every pose is hit fast and then held.
   Pose = [R out, R up, R fwd, L out, L up, L fwd, torso yaw, torso lean, crouch, hop, kick R, kick L, twirl] */
const LOCK: Record<string, number[]> = {
  twirl: [0.35, 0.25, 0.9, 0.35, 0.25, 0.9, 0, 0.05, 0, 0, 0, 0, 1],
  lock: [0.6, -0.3, 0.75, 0.6, -0.3, 0.75, 0, 0.26, 0.7, 0, 0, 0, 0],
  ptR: [0.85, 0.4, 0.5, 0.7, -0.7, 0.05, 0.4, -0.05, 0, 0, 0, 0.6, 0],
  ptL: [0.7, -0.7, 0.05, 0.85, 0.4, 0.5, -0.4, -0.05, 0, 0, 0.6, 0, 0],
  up: [0.3, 1, 0.2, 0.3, 1, 0.2, 0, -0.1, 0, 0.3, 0, 0, 0],
  deep: [0.75, -0.2, 0.6, 0.75, -0.2, 0.6, 0, 0.32, 1, 0, 0, 0, 0],
}
const LOCK_SEQ = ['twirl', 'lock', 'ptR', 'lock', 'ptL', 'lock', 'up', 'deep']
const LOCK_BEAT = 0.5
const lockP = new Array<number>(13).fill(0)

/** Blend clips by speed, then layer the signature move on the bones. */
export function tickModel(dt: number, sp: number) {
  const rig = KM.rig
  if (!rig) return
  const t = player.t
  const perform = performing()
  const boosting = t < hero.boostUntil || (hero.sprint && sp > 2)
  const tw = sp > 0.6 && !boosting ? 1 : 0
  const tr = sp > 0.6 && boosting ? 1 : 0
  const k = Math.min(1, dt * 10)
  KM.wWalk += (tw - KM.wWalk) * k
  KM.wRun += (tr - KM.wRun) * k
  const A = rig.acts
  A.walk.setEffectiveWeight(KM.wWalk)
  A.sprint?.setEffectiveWeight(KM.wRun)
  A.idle.setEffectiveWeight(Math.max(0, 1 - KM.wWalk - KM.wRun))
  A.walk.setEffectiveTimeScale(0.6 + sp / 8)
  const B = rig.bones
  const dancing = hero.key === 'dance' && perform && hero.jump <= 0 && sp < 0.5
  let P: number[] | null = null
  if (dancing) {
    // Stay on the music's beat when the dance track is playing.
    const bt = (musicBeatTime('dance') ?? t) / LOCK_BEAT
    const i = Math.floor(bt) % 8
    const u0 = Math.min(1, (bt % 1) / 0.3)
    const u = 1 - Math.pow(1 - u0, 3)
    const a = LOCK[LOCK_SEQ[(i + 7) % 8]]
    const b = LOCK[LOCK_SEQ[i]]
    for (let j = 0; j < 13; j++) lockP[j] = a[j] + (b[j] - a[j]) * u
    P = lockP
  }
  for (const n of ['holding-both', 'holding-right']) A[n]?.setEffectiveWeight(KM.hold === n ? 8 : 0)
  A.crouch?.setEffectiveWeight(P ? P[8] * 2.5 : 0)
  for (const n in rig.rest) B[n].quaternion.copy(rig.rest[n])
  rig.mixer.update(dt)
  player.body!.updateWorldMatrix(true, false)
  const sR = rig.side.right
  const sL = rig.side.left
  KM.dY = 0
  KM.dYaw = 0
  if (hero.key === 'dance') {
    if (P) {
      // Torso first so the arms are aimed on top of it.
      if (B['torso']) {
        B['torso'].rotateY(sR * P[6])
        B['torso'].rotateX(P[7])
      }
      if (B['head']) {
        B['head'].rotateY(sR * P[6] * 0.5)
        B['head'].rotateX(-P[7] * 0.8)
      }
      B['leg-right']?.rotateX(-P[10])
      B['leg-left']?.rotateX(-P[11])
      const tw2 = P[12]
      const ang = ((t * Math.PI * 2) / LOCK_BEAT) * 2
      const co = Math.cos(ang) * 0.45 * tw2
      const si = Math.sin(ang) * 0.45 * tw2
      aimArm('arm-right', sR * (P[0] + co), P[1] + si, P[2], false, 1)
      aimArm('arm-left', sL * (P[3] - co), P[4] + si, P[5], false, 1)
      KM.dY = P[9]
      KM.dYaw = sR * P[6] * 0.3
    } else if (hero.jump > 0) {
      aimArm('arm-right', sR * 0.35, 1, 0.2, false, 1)
      aimArm('arm-left', sL * 0.35, 1, 0.2, false, 1)
    } else if (sp > 0.5) {
      // Walking: pump the arms on the beat.
      const beat = Math.sin(t * 7)
      aimArm('arm-right', sR * 0.7, -0.3 + beat * 0.5, 0.6, false, 0.8)
      aimArm('arm-left', sL * 0.7, -0.3 - beat * 0.5, 0.6, false, 0.8)
      B['head']?.rotateX(Math.abs(beat) * 0.12)
    }
  }
  if (hero.key === 'book' && perform && B['head']) B['head'].rotateX(0.09 + Math.sin(t * 0.9) * 0.02)
  if (KM.brew && KM.brew.k > 0.02) {
    // The pouring arm follows the kettle.
    const b = KM.brew
    const kp = b.kettle.position
    B['torso']?.rotateX(0.07 * b.k)
    B['head']?.rotateX(0.06 * b.k)
    aimArm('arm-right', kp.x, kp.y + 0.1, kp.z, true, b.k)
  }
  if (KM.solder && KM.solder.k > 0.02) {
    const so = KM.solder
    B['head']?.rotateX(0.07 * so.k)
    aimArm('arm-right', so.tgt.x + sR * 0.3, so.tgt.y + 0.2, so.tgt.z, true, so.k)
  }
}

const kV = new THREE.Vector3()
const kW = new THREE.Vector3()

/** Re-place props at their bone anchors and run the hand-pour / page-turn / soldering loops. */
export function poseProps() {
  const rig = KM.rig
  if (!rig || !player.body) return
  player.group.updateMatrixWorld(true)
  const anchor = (n: string) => (n === 'head' ? rig.head.c : rig.anchors[n])
  for (const p of KM.props) {
    kV.set(0, 0, 0)
    for (const n of p.bones) {
      kW.copy(anchor(n))
      rig.bones[n].localToWorld(kW)
      kV.add(kW)
    }
    kV.multiplyScalar(1 / p.bones.length)
    player.body.worldToLocal(kV)
    p.obj.position.copy(kV).add(p.off)
  }
  const t = player.t
  const perform = performing()
  if (KM.brew) {
    // Hand pour: the kettle swings over the dripper, tilts, and a thin stream circles into it.
    const B = KM.brew
    const ph = (t % 7) / 7
    const want = t < B.until || (perform && ph < 0.68) ? 1 : 0
    B.k += (want - B.k) * 0.12
    const dir = Math.sign(B.server.position.x - B.kettle.position.x) || 1
    kW.copy(B.server.position)
    kW.x += -dir * 0.34 + Math.cos(t * 3.2) * 0.06
    kW.y += 0.44 + Math.sin(t * 1.6) * 0.03
    kW.z += Math.sin(t * 3.2) * 0.06
    B.kettle.position.lerp(kW, B.k)
    B.kettle.scale.x = dir
    B.kettle.rotation.z = -dir * 0.75 * B.k
    const pouring = B.k > 0.85
    B.stream.visible = pouring
    if (pouring) {
      const top = B.kettle.position.y - 0.02
      const bot = B.server.position.y + 0.38
      B.stream.scale.y = Math.max(0.02, top - bot)
      B.stream.position.set(B.server.position.x + Math.cos(t * 3.2) * 0.06, (top + bot) / 2, B.server.position.z + Math.sin(t * 3.2) * 0.06)
      if (Math.random() < 0.2) {
        B.server.getWorldPosition(kV)
        spawn('#FFFFFF', kV.x, kV.y + 0.5, kV.z, (Math.random() - 0.5) * 0.3, 0.6, (Math.random() - 0.5) * 0.3, 1.1, 0.1)
      }
    }
    const lvl = perform || t < B.until ? Math.min(1, ph / 0.68) : 0.6
    B.fill.scale.y = 0.15 + 0.85 * lvl
    B.fill.position.y = 0.01 + 0.09 * (0.15 + 0.85 * lvl)
  }
  if (KM.book) {
    // Turn a page every few seconds.
    const ph = (t % 3.4) / 3.4
    const f = perform && ph > 0.78 ? (ph - 0.78) / 0.22 : 0
    KM.book.page.rotation.z = 0.2 + (Math.PI - 0.4) * (f * f * (3 - 2 * f))
    KM.book.page.visible = f > 0
    KM.book.grp.rotation.x = 0.12 + Math.sin(t * 1.1) * 0.03
  }
  if (KM.solder) {
    const so = KM.solder
    so.k += ((perform ? 1 : 0) - so.k) * 0.12
    if (t > so.next) {
      so.next = t + 0.9 + Math.random() * 0.5
      so.spot.set(-0.3 + Math.random() * 0.26, 0.07, (Math.random() - 0.5) * 0.2)
    }
    const dab = Math.abs(Math.sin((so.next - t) * 5))
    so.board.updateMatrixWorld(true)
    kW.copy(so.spot)
    kW.y += 0.02 + dab * 0.12
    so.board.localToWorld(kW)
    player.body.worldToLocal(kW)
    so.tgt.copy(kW)
    so.iron.position.lerp(kW, so.k)
    so.iron.rotation.set(0.5 * so.k, 0, -0.95 * so.k * rig.side.right)
    so.hot.visible = so.k > 0.5
    if (so.k > 0.8 && dab < 0.25) {
      so.iron.getWorldPosition(kV)
      if (Math.random() < 0.5)
        spawn(Math.random() < 0.5 ? '#FFE08A' : '#FF9A3D', kV.x, kV.y, kV.z, (Math.random() - 0.5) * 2.2, 0.8 + Math.random() * 1.6, (Math.random() - 0.5) * 2.2, 0.35, 0.06)
      if (Math.random() < 0.15) spawn('#E8E0D6', kV.x, kV.y + 0.05, kV.z, (Math.random() - 0.5) * 0.2, 0.7, (Math.random() - 0.5) * 0.2, 1.2, 0.1)
    }
  }
}
