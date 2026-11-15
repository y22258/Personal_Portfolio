import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Image, RoundedBox, useCursor } from '@react-three/drei'
import { Color, type Group } from 'three'
import { tokens } from '../design/tokens'
import { profile, type Project } from '../content/profile'
import { zoneById } from '../content/zones'
import { useGameStore } from '../store/useGameStore'
import { damp } from '../utils/math'
import { ZoneStage } from './ZoneStage'

const zone = zoneById.projects
const RADIUS = 7

/** A curved gallery of project cards. Clicking one selects it in the side panel. */
export default function ProjectsScene() {
  const projects = profile.projects
  const spread = Math.min(Math.PI * 0.8, projects.length * 0.45)

  return (
    <ZoneStage zone={zone} camera={[0, 2.8, 10]} target={[0, 1.8, -1]}>
      {projects.map((project, i) => {
        const t = projects.length > 1 ? i / (projects.length - 1) : 0.5
        const a = -spread / 2 + t * spread
        return (
          <ProjectCard
            key={project.id}
            project={project}
            index={i}
            position={[Math.sin(a) * RADIUS, 1.8, -Math.cos(a) * RADIUS + 3]}
            rotationY={-a}
          />
        )
      })}
    </ZoneStage>
  )
}

interface ProjectCardProps {
  project: Project
  index: number
  position: [number, number, number]
  rotationY: number
}

function ProjectCard({ project, index, position, rotationY }: ProjectCardProps) {
  const group = useRef<Group>(null)
  const [hovered, setHovered] = useState(false)
  const selected = useGameStore((s) => s.selectedProject === project.id)
  const selectProject = useGameStore((s) => s.selectProject)
  useCursor(hovered)

  const tint = new Color(zone.color).offsetHSL(index * 0.07, 0, 0).getStyle()

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    const lift = selected ? 0.5 : hovered ? 0.2 : 0
    g.position.y = position[1] + lift + Math.sin(state.clock.elapsedTime + index) * 0.05
    const s = selected ? 1.12 : 1
    g.scale.setScalar(g.scale.x + (s - g.scale.x) * damp(10, dt))
  })

  return (
    <group
      ref={group}
      position={position}
      rotation-y={rotationY}
      onClick={(e) => {
        e.stopPropagation()
        selectProject(selected ? null : project.id)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      <RoundedBox args={[2.4, 1.6, 0.1]} radius={0.06} castShadow>
        <meshStandardMaterial color={selected ? zone.color : tokens.color.surface} />
      </RoundedBox>
      {project.cover ? (
        <Image url={project.cover} scale={[2.2, 1.4]} position-z={0.06} />
      ) : (
        <mesh position-z={0.06}>
          <planeGeometry args={[2.2, 1.4]} />
          <meshStandardMaterial color={tint} />
        </mesh>
      )}
      <Html center position={[0, -1.15, 0]} zIndexRange={[10, 0]}>
        <span className={`scene-tag${selected ? ' scene-tag--strong' : ''}`}>{project.title}</span>
      </Html>
    </group>
  )
}
