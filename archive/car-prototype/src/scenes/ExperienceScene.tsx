import { useMemo } from 'react'
import { Html, Line } from '@react-three/drei'
import { profile } from '../content/profile'
import { zoneById } from '../content/zones'
import { ZoneStage } from './ZoneStage'

const zone = zoneById.experience

/** Timeline as rising pillars — oldest on the left, newest (tallest) on the right. */
export default function ExperienceScene() {
  // profile.experience is newest-first; the timeline reads left → right.
  const items = useMemo(() => [...profile.experience].reverse(), [])
  const span = 10
  const pillars = items.map((item, i) => {
    const x = items.length > 1 ? -span / 2 + (i / (items.length - 1)) * span : 0
    const height = 1 + i * 0.8
    return { item, x, z: Math.sin(i * 1.3) * 1.2, height }
  })
  const path = pillars.map((p) => [p.x, p.height + 0.15, p.z] as [number, number, number])

  return (
    <ZoneStage zone={zone} camera={[0, 4.5, 11]} target={[0, 2, 0]}>
      {pillars.map(({ item, x, z, height }) => (
        <group key={item.period} position={[x, 0, z]}>
          <mesh position-y={height / 2} castShadow>
            <cylinderGeometry args={[0.45, 0.55, height, 6]} />
            <meshStandardMaterial color={zone.color} flatShading />
          </mesh>
          <mesh position-y={height + 0.15}>
            <sphereGeometry args={[0.2, 16, 16]} />
            <meshStandardMaterial color="#ffffff" emissive={zone.color} emissiveIntensity={0.8} />
          </mesh>
          <Html center position={[0, height + 0.9, 0]} zIndexRange={[10, 0]}>
            <div className="scene-card">
              <small>{item.period}</small>
              <strong>{item.title}</strong>
              <span>{item.org}</span>
            </div>
          </Html>
        </group>
      ))}
      {path.length > 1 && <Line points={path} color={zone.color} lineWidth={2} dashed dashSize={0.3} gapSize={0.2} />}
    </ZoneStage>
  )
}
