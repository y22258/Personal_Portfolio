import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Html, Sparkles } from '@react-three/drei'
import type { Group } from 'three'
import { profile } from '../content/profile'
import { zoneById } from '../content/zones'
import { ZoneStage } from './ZoneStage'

const zone = zoneById.about

/** "You" as a floating crystal, orbited by your interests. */
export default function AboutScene() {
  const orbit = useRef<Group>(null)
  const interests = profile.about.interests

  useFrame((_, dt) => {
    if (orbit.current) orbit.current.rotation.y += dt * 0.3
  })

  return (
    <ZoneStage zone={zone} camera={[0, 3.5, 9]} target={[0, 2, 0]}>
      <Float speed={2} rotationIntensity={0.6} floatIntensity={0.8}>
        <mesh position={[0, 2.2, 0]} castShadow>
          <icosahedronGeometry args={[1.3, 0]} />
          <meshStandardMaterial color={zone.color} flatShading roughness={0.35} />
        </mesh>
      </Float>

      <group ref={orbit} position={[0, 2.2, 0]}>
        {interests.map((label, i) => {
          const a = (i / interests.length) * Math.PI * 2
          return (
            <group key={label} position={[Math.cos(a) * 3.4, Math.sin(a * 2) * 0.6, Math.sin(a) * 3.4]}>
              <mesh castShadow>
                <sphereGeometry args={[0.28, 24, 24]} />
                <meshStandardMaterial color="#ffffff" emissive={zone.color} emissiveIntensity={0.4} />
              </mesh>
              <Html center position={[0, 0.6, 0]} zIndexRange={[10, 0]}>
                <span className="scene-tag">{label}</span>
              </Html>
            </group>
          )
        })}
      </group>

      <Sparkles count={70} scale={[12, 6, 12]} position={[0, 3, 0]} size={3} color={zone.color} />
    </ZoneStage>
  )
}
