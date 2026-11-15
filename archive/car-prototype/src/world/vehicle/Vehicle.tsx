import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { Quaternion, Vector3 } from 'three'
import { useInput } from '../../input/inputStore'
import { useGameStore } from '../../store/useGameStore'
import { approach, clamp } from '../../utils/math'
import { CarModel } from './CarModel'
import { VEHICLE } from './config'
import { vehicleState } from './vehicleState'

const _q = new Quaternion()
const _fwd = new Vector3()
const _right = new Vector3()
const _vel = new Vector3()

/**
 * Arcade car on a Rapier dynamic body. Instead of simulating wheels we set the
 * velocity each frame (throttle along the heading, sideways slip damped away),
 * which keeps it predictable while still letting it shove crates around.
 * Remount it (via `key`) to respawn at the store's `spawn`.
 */
export function Vehicle() {
  const body = useRef<RapierRigidBody>(null)
  const spawn = useGameStore((s) => s.spawn)

  // Publish the spawn point before the first frame so the camera can snap to it.
  useLayoutEffect(() => {
    vehicleState.position.set(...spawn.position)
    vehicleState.heading.set(Math.sin(spawn.yaw), 0, Math.cos(spawn.yaw))
    vehicleState.speed = 0
  }, [spawn])

  useFrame((_, dt) => {
    const rb = body.current
    if (!rb) return
    const delta = Math.min(dt, 1 / 30)

    const input = useInput.getState()
    const canDrive = useGameStore.getState().phase === 'driving'
    const throttle = canDrive ? Number(input.forward) - Number(input.backward) : 0
    const steer = canDrive ? Number(input.left) - Number(input.right) : 0

    const r = rb.rotation()
    _q.set(r.x, r.y, r.z, r.w)
    _fwd.set(0, 0, 1).applyQuaternion(_q).setY(0).normalize()
    _right.set(_fwd.z, 0, -_fwd.x)

    const v = rb.linvel()
    _vel.set(v.x, v.y, v.z)
    let speed = _vel.dot(_fwd)
    let lateral = _vel.dot(_right)

    if (throttle !== 0) {
      const opposing = Math.abs(speed) > 0.5 && Math.sign(throttle) !== Math.sign(speed)
      speed += throttle * (opposing ? VEHICLE.brake : VEHICLE.accel) * delta
    } else {
      speed = approach(speed, 0, VEHICLE.coastDrag * delta)
    }
    if (canDrive && input.brake) speed = approach(speed, 0, VEHICLE.brake * delta)
    speed = clamp(speed, -VEHICLE.maxReverse, VEHICLE.maxSpeed)
    lateral *= Math.max(0, 1 - VEHICLE.grip * delta)

    rb.setLinvel(
      { x: _fwd.x * speed + _right.x * lateral, y: v.y, z: _fwd.z * speed + _right.z * lateral },
      true,
    )
    // Steering only works while moving, and flips when reversing — like a real car.
    rb.setAngvel({ x: 0, y: steer * VEHICLE.turnRate * clamp(speed / 6, -1, 1), z: 0 }, true)

    const p = rb.translation()
    vehicleState.position.set(p.x, p.y, p.z)
    vehicleState.heading.copy(_fwd)
    vehicleState.speed = speed
    vehicleState.steer = steer

    if (p.y < VEHICLE.resetY) useGameStore.getState().resetVehicle()
  })

  return (
    <RigidBody
      ref={body}
      name="vehicle"
      colliders={false}
      position={spawn.position}
      rotation={[0, spawn.yaw, 0]}
      enabledRotations={[false, true, false]}
      canSleep={false}
      ccd
    >
      <CuboidCollider args={[0.8, 0.45, 1.5]} position={[0, 0.45, 0]} friction={0} density={2} />
      <CarModel />
    </RigidBody>
  )
}
