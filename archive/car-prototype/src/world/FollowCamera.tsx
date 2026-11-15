import { useLayoutEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { damp } from '../utils/math'
import { vehicleState } from './vehicle/vehicleState'

/** Fixed-angle, isometric-ish follow camera: W always drives "up" the screen. */
const OFFSET = new Vector3(0, 14, 15)
const _desired = new Vector3()
const _look = new Vector3()
const _ahead = new Vector3()

export function FollowCamera() {
  const camera = useThree((s) => s.camera)

  useLayoutEffect(() => {
    _look.copy(vehicleState.position)
    camera.position.copy(vehicleState.position).add(OFFSET)
    camera.lookAt(_look)
  }, [camera])

  useFrame((_, dt) => {
    // Look slightly ahead of the car in the direction it is moving.
    _ahead.copy(vehicleState.heading).multiplyScalar(vehicleState.speed * 0.25).add(vehicleState.position)
    _desired.copy(_ahead).add(OFFSET)
    camera.position.lerp(_desired, damp(4, dt))
    _look.lerp(_ahead, damp(6, dt))
    camera.lookAt(_look)
  })

  return null
}
