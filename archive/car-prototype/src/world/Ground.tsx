import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { tokens } from '../design/tokens'
import { WORLD_HALF_SIZE, zones } from '../content/zones'
import { GroundSign } from './GroundSign'

const WALL_HEIGHT = 3

/** Ground plane, invisible boundary walls, roads to each zone and the welcome sign. */
export function Ground() {
  const size = WORLD_HALF_SIZE

  return (
    <>
      <RigidBody type="fixed" colliders={false} friction={0.8}>
        <CuboidCollider args={[size, 0.5, size]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[size, WALL_HEIGHT, 0.5]} position={[0, WALL_HEIGHT, -size]} />
        <CuboidCollider args={[size, WALL_HEIGHT, 0.5]} position={[0, WALL_HEIGHT, size]} />
        <CuboidCollider args={[0.5, WALL_HEIGHT, size]} position={[-size, WALL_HEIGHT, 0]} />
        <CuboidCollider args={[0.5, WALL_HEIGHT, size]} position={[size, WALL_HEIGHT, 0]} />
      </RigidBody>

      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[size * 2, size * 2]} />
        <meshStandardMaterial color={tokens.color.ground} roughness={1} />
      </mesh>

      {/* Centre plaza */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.01} receiveShadow>
        <circleGeometry args={[9, 48]} />
        <meshStandardMaterial color={tokens.color.road} roughness={1} />
      </mesh>

      {zones.map((zone) => {
        const [x, , z] = zone.position
        const dist = Math.hypot(x, z)
        return (
          <group key={zone.id} position={[x / 2, 0.008, z / 2]} rotation-y={Math.atan2(x, z)}>
            <mesh rotation-x={-Math.PI / 2} receiveShadow>
              <planeGeometry args={[4, dist]} />
              <meshStandardMaterial color={tokens.color.road} roughness={1} />
            </mesh>
          </group>
        )
      })}

      <GroundSign position={[0, 0.02, 1.5]} />
    </>
  )
}
