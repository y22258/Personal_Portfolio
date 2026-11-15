import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { tokens } from '../../design/tokens'
import { damp } from '../../utils/math'
import { VEHICLE } from './config'
import { vehicleState } from './vehicleState'

const WHEELS: { position: [number, number, number]; front: boolean }[] = [
  { position: [0.85, VEHICLE.wheelRadius, 1.0], front: true },
  { position: [-0.85, VEHICLE.wheelRadius, 1.0], front: true },
  { position: [0.85, VEHICLE.wheelRadius, -1.0], front: false },
  { position: [-0.85, VEHICLE.wheelRadius, -1.0], front: false },
]

/**
 * Placeholder car built from primitives, facing +Z.
 * Swap for a GLTF (public/models/car.glb + drei useGLTF) once the design is final.
 */
export function CarModel() {
  const steerGroups = useRef<(Group | null)[]>([])
  const spinGroups = useRef<(Group | null)[]>([])
  const bodyGroup = useRef<Group>(null)

  useFrame((_, dt) => {
    const { speed, steer } = vehicleState
    for (let i = 0; i < WHEELS.length; i++) {
      const spin = spinGroups.current[i]
      if (spin) spin.rotation.x += (speed * dt) / VEHICLE.wheelRadius
      const steerGroup = steerGroups.current[i]
      if (steerGroup && WHEELS[i].front) {
        steerGroup.rotation.y += (steer * 0.45 - steerGroup.rotation.y) * damp(12, dt)
      }
    }
    // A little body roll sells the motion.
    if (bodyGroup.current) {
      const roll = -steer * Math.min(Math.abs(speed) / VEHICLE.maxSpeed, 1) * 0.08
      bodyGroup.current.rotation.z += (roll - bodyGroup.current.rotation.z) * damp(8, dt)
    }
  })

  return (
    <group>
      <group ref={bodyGroup}>
        <mesh position={[0, 0.6, 0]} castShadow>
          <boxGeometry args={[1.6, 0.5, 3]} />
          <meshStandardMaterial color={tokens.color.vehicle} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.08, -0.25]} castShadow>
          <boxGeometry args={[1.3, 0.48, 1.5]} />
          <meshStandardMaterial color={tokens.color.vehicleTrim} roughness={0.3} />
        </mesh>
        {[0.5, -0.5].map((x) => (
          <mesh key={x} position={[x, 0.65, 1.51]}>
            <boxGeometry args={[0.35, 0.16, 0.04]} />
            <meshStandardMaterial color="#fff6d6" emissive="#fff1b8" emissiveIntensity={1.5} />
          </mesh>
        ))}
      </group>

      {WHEELS.map((w, i) => (
        <group key={i} position={w.position} ref={(el) => void (steerGroups.current[i] = el)}>
          <group ref={(el) => void (spinGroups.current[i] = el)}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[VEHICLE.wheelRadius, VEHICLE.wheelRadius, 0.3, 16]} />
              <meshStandardMaterial color={tokens.color.vehicleTrim} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <boxGeometry args={[0.32, 0.08, 0.08]} />
              <meshStandardMaterial color={tokens.color.surface} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}
