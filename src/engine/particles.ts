/** A small pool of box particles: steam, pages, notes, sparks, dust. */
import * as THREE from 'three'
import { boxGeo } from './gfx'
import { scene } from './state'

interface Part {
  m: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>
  life: number
  max: number
  vx: number
  vy: number
  vz: number
  spin: number
}

const parts: Part[] = []
for (let i = 0; i < 28; i++) {
  const m = new THREE.Mesh(boxGeo as THREE.BoxGeometry, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true }))
  m.visible = false
  scene.add(m)
  parts.push({ m, life: 0, max: 1, vx: 0, vy: 0, vz: 0, spin: 0 })
}

export function spawn(color: string, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number) {
  const p = parts.find((q) => q.life <= 0) ?? parts[0]
  p.m.material.color.set(color)
  p.m.scale.set(size, size, size * 0.4)
  p.m.position.set(x, y, z)
  p.m.visible = true
  p.vx = vx
  p.vy = vy
  p.vz = vz
  p.life = p.max = life
  p.spin = (Math.random() - 0.5) * 8
}

export function tickParts(dt: number) {
  for (const p of parts) {
    if (p.life <= 0) continue
    p.life -= dt
    if (p.life <= 0) {
      p.m.visible = false
      continue
    }
    p.m.position.x += p.vx * dt
    p.m.position.y += p.vy * dt
    p.m.position.z += p.vz * dt
    p.m.rotation.y += p.spin * dt
    p.m.rotation.x += p.spin * 0.6 * dt
    p.m.material.opacity = Math.min(1, (p.life / p.max) * 1.6)
  }
}
