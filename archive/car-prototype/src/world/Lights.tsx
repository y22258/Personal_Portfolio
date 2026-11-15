import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { DirectionalLight } from 'three'
import { tokens } from '../design/tokens'
import { vehicleState } from './vehicle/vehicleState'

/** Sun light that travels with the car so a small shadow map stays sharp. */
export function Lights() {
  const sun = useRef<DirectionalLight>(null)

  useFrame(() => {
    const light = sun.current
    if (!light) return
    const p = vehicleState.position
    light.position.set(p.x + 18, 30, p.z + 12)
    light.target.position.set(p.x, 0, p.z)
    light.target.updateMatrixWorld()
  })

  return (
    <>
      <hemisphereLight args={[tokens.color.sky, tokens.color.ground, 1.4]} />
      <directionalLight
        ref={sun}
        castShadow
        intensity={2.2}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-far={80}
        shadow-bias={-0.0005}
      />
    </>
  )
}
