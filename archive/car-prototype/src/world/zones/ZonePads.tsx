import { useRef, type CSSProperties } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import type { Mesh } from 'three'
import { zones, type Zone, type ZoneId } from '../../content/zones'
import { useGameStore } from '../../store/useGameStore'
import { damp } from '../../utils/math'
import { vehicleState } from '../vehicle/vehicleState'

/** Glowing pads in the world. Parking on one shows the "enter" prompt. */
export function ZonePads() {
  // Distance check instead of physics sensors: one cheap loop, no event plumbing.
  useFrame(() => {
    const p = vehicleState.position
    let nearest: ZoneId | null = null
    let best = Infinity
    for (const zone of zones) {
      const d = Math.hypot(p.x - zone.position[0], p.z - zone.position[2])
      if (d < zone.radius && d < best) {
        best = d
        nearest = zone.id
      }
    }
    const game = useGameStore.getState()
    if (game.nearbyZone !== nearest) game.setNearbyZone(nearest)
  })

  return zones.map((zone) => <ZonePad key={zone.id} zone={zone} />)
}

function ZonePad({ zone }: { zone: Zone }) {
  const active = useGameStore((s) => s.nearbyZone === zone.id)
  const beacon = useRef<Mesh>(null)

  useFrame((state, dt) => {
    const mesh = beacon.current
    if (!mesh) return
    mesh.rotation.y += dt * (active ? 2.5 : 0.8)
    mesh.position.y = 3 + Math.sin(state.clock.elapsedTime * 2) * 0.25
    const target = active ? 1.35 : 1
    mesh.scale.setScalar(mesh.scale.x + (target - mesh.scale.x) * damp(8, dt))
  })

  return (
    <group position={zone.position}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <ringGeometry args={[zone.radius - 0.35, zone.radius, 64]} />
        <meshBasicMaterial color={zone.color} transparent opacity={active ? 1 : 0.75} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.015}>
        <circleGeometry args={[zone.radius, 64]} />
        <meshBasicMaterial color={zone.color} transparent opacity={active ? 0.3 : 0.12} depthWrite={false} />
      </mesh>
      <mesh ref={beacon} castShadow>
        <octahedronGeometry args={[0.9]} />
        <meshStandardMaterial
          color={zone.color}
          emissive={zone.color}
          emissiveIntensity={active ? 0.6 : 0.15}
          flatShading
        />
      </mesh>
      <Html position={[0, 5, 0]} center zIndexRange={[10, 0]}>
        <div
          className={`zone-label${active ? ' is-active' : ''}`}
          style={{ '--zone': zone.color } as CSSProperties}
        >
          <strong>{zone.title}</strong>
          <span>{zone.subtitle}</span>
        </div>
      </Html>
    </group>
  )
}
