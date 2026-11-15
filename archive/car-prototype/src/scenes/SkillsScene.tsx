import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, useCursor } from '@react-three/drei'
import { Color, type Group } from 'three'
import { profile, type Skill } from '../content/profile'
import { zoneById } from '../content/zones'
import { ZoneStage } from './ZoneStage'

const zone = zoneById.skills

/** Each skill category is a ring of orbs; orb size = proficiency. Hover to read. */
export default function SkillsScene() {
  return (
    <ZoneStage zone={zone} camera={[0, 6, 11]} target={[0, 2, 0]}>
      {profile.skills.map((group, i) => (
        <SkillRing key={group.category} category={group.category} items={group.items} index={i} />
      ))}
    </ZoneStage>
  )
}

function SkillRing({ category, items, index }: { category: string; items: Skill[]; index: number }) {
  const ring = useRef<Group>(null)
  const radius = 2.2 + index * 1.7
  const color = useMemo(() => new Color(zone.color).offsetHSL(index * 0.06, 0, index * 0.08), [index])

  useFrame((_, dt) => {
    if (ring.current) ring.current.rotation.y += dt * (index % 2 ? -0.15 : 0.2)
  })

  return (
    <group position={[0, 1 + index * 0.9, 0]}>
      <mesh rotation-x={-Math.PI / 2}>
        <ringGeometry args={[radius - 0.02, radius + 0.02, 96]} />
        <meshBasicMaterial color={color} transparent opacity={0.35} />
      </mesh>
      <Html position={[radius + 0.6, 0, 0]} center zIndexRange={[10, 0]}>
        <span className="scene-tag scene-tag--strong">{category}</span>
      </Html>
      <group ref={ring}>
        {items.map((skill, j) => {
          const a = (j / items.length) * Math.PI * 2 + index * 0.6
          return (
            <SkillOrb
              key={skill.name}
              skill={skill}
              color={color}
              position={[Math.cos(a) * radius, 0, Math.sin(a) * radius]}
            />
          )
        })}
      </group>
    </group>
  )
}

function SkillOrb({ skill, color, position }: { skill: Skill; color: Color; position: [number, number, number] }) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  const size = 0.18 + skill.level * 0.07

  return (
    <group position={position}>
      <mesh
        castShadow
        scale={hovered ? 1.25 : 1}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[size, 32, 32]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={hovered ? 0.8 : 0.2} />
      </mesh>
      {hovered && (
        <Html center position={[0, size + 0.45, 0]} zIndexRange={[10, 0]}>
          <span className="scene-tag">
            {skill.name} · {'●'.repeat(skill.level)}
            {'○'.repeat(5 - skill.level)}
          </span>
        </Html>
      )}
    </group>
  )
}
