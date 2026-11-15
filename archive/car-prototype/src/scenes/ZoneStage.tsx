import { useLayoutEffect, type ReactNode } from 'react'
import { useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { PerspectiveCamera } from 'three'
import { tokens } from '../design/tokens'
import type { Zone } from '../content/zones'

/** Keep in sync with `.zone-panel` in global.css: 420px wide + 16px margin. */
const PANEL_SPACE = 436
const MOBILE_BREAKPOINT = 720

interface ZoneStageProps {
  zone: Zone
  children: ReactNode
  camera?: [number, number, number]
  target?: [number, number, number]
}

/** Shared backdrop for every zone interior: lighting, floor and orbit camera. */
export function ZoneStage({ zone, children, camera = [0, 3, 10], target = [0, 1.5, 0] }: ZoneStageProps) {
  const cam = useThree((s) => s.camera)

  const size = useThree((s) => s.size)

  useLayoutEffect(() => {
    cam.position.set(...camera)
    cam.lookAt(...target)
  }, [cam]) // only on entering the zone; afterwards OrbitControls owns the camera

  // Re-centre the scene in the space the content panel leaves free.
  useLayoutEffect(() => {
    if (!(cam instanceof PerspectiveCamera)) return
    const { width, height } = size
    if (width > MOBILE_BREAKPOINT) cam.setViewOffset(width, height, PANEL_SPACE / 2, 0, width, height)
    else cam.setViewOffset(width, height, 0, height * 0.22, width, height)
    return () => cam.clearViewOffset()
  }, [cam, size])

  return (
    <>
      <color attach="background" args={[tokens.color.stageBg]} />
      <fog attach="fog" args={[tokens.color.stageBg, 16, 40]} />
      <hemisphereLight args={['#ffffff', tokens.color.stageFloor, 0.9]} />
      <directionalLight position={[5, 10, 6]} intensity={2} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[0, 4, 0]} color={zone.color} intensity={30} distance={14} />

      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[14, 64]} />
        <meshStandardMaterial color={tokens.color.stageFloor} roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <ringGeometry args={[13.6, 14, 64]} />
        <meshBasicMaterial color={zone.color} />
      </mesh>

      <OrbitControls
        makeDefault
        target={target}
        enablePan={false}
        minDistance={5}
        maxDistance={16}
        maxPolarAngle={Math.PI / 2.1}
        autoRotate
        autoRotateSpeed={0.4}
      />
      {children}
    </>
  )
}
