import { useMemo } from 'react'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { tokens } from '../design/tokens'
import { WORLD_HALF_SIZE, zones } from '../content/zones'
import { distToSegment, mulberry32 } from '../utils/math'

const TREE_COUNT = 70

/** Deterministic tree layout that keeps roads, the plaza and zone pads clear. */
function useTreeLayout() {
  return useMemo(() => {
    const rand = mulberry32(42)
    const trees: { x: number; z: number; scale: number }[] = []
    for (let attempt = 0; trees.length < TREE_COUNT && attempt < 2000; attempt++) {
      const x = (rand() * 2 - 1) * (WORLD_HALF_SIZE - 3)
      const z = (rand() * 2 - 1) * (WORLD_HALF_SIZE - 3)
      if (Math.hypot(x, z) < 13) continue
      const blocked = zones.some(
        (zone) =>
          Math.hypot(x - zone.position[0], z - zone.position[2]) < zone.radius + 5 ||
          distToSegment(x, z, 0, 0, zone.position[0], zone.position[2]) < 4,
      )
      if (!blocked) trees.push({ x, z, scale: 0.8 + rand() * 0.7 })
    }
    return trees
  }, [])
}

function Tree({ x, z, scale }: { x: number; z: number; scale: number }) {
  return (
    <RigidBody type="fixed" colliders={false} position={[x, 0, z]}>
      <CylinderCollider args={[1, 0.35 * scale]} position={[0, 1, 0]} />
      <group scale={scale}>
        <mesh position={[0, 0.6, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.25, 1.2, 6]} />
          <meshStandardMaterial color={tokens.color.trunk} flatShading />
        </mesh>
        <mesh position={[0, 1.9, 0]} castShadow>
          <coneGeometry args={[1.1, 2.2, 7]} />
          <meshStandardMaterial color={tokens.color.tree} flatShading />
        </mesh>
      </group>
    </RigidBody>
  )
}

/** A pyramid of light crates near the start. */
function CrateStack({ origin }: { origin: [number, number, number] }) {
  const crates = useMemo(() => {
    const out: [number, number, number][] = []
    const rows = 3
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < rows - row; i++) {
        out.push([origin[0] + (i - (rows - row - 1) / 2) * 0.85, 0.4 + row * 0.82, origin[2]])
      }
    }
    return out
  }, [origin])

  return crates.map((position, i) => (
    <RigidBody key={i} position={position} colliders={false} linearDamping={0.4} angularDamping={0.4}>
      <CuboidCollider args={[0.4, 0.4, 0.4]} density={0.3} />
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial color={tokens.color.crate} />
      </mesh>
    </RigidBody>
  ))
}

export function Props() {
  const trees = useTreeLayout()
  return (
    <>
      {trees.map((t, i) => (
        <Tree key={i} {...t} />
      ))}
      <CrateStack origin={[6, 0, -4]} />
      <CrateStack origin={[-7, 0, -2]} />
    </>
  )
}
