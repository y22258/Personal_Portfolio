import { Suspense, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { ZoneScene } from '../scenes/ZoneScene'
import { useGameStore } from '../store/useGameStore'
import { World } from './World'

/** Fires once everything inside the first Suspense boundary has loaded. */
function ReadySignal() {
  const setReady = useGameStore((s) => s.setReady)
  useEffect(setReady, [setReady])
  return null
}

/** The single WebGL canvas. Shows either the driving world or one zone interior. */
export function Canvas3D() {
  const activeZone = useGameStore((s) => s.activeZone)

  return (
    <Canvas
      className="canvas3d"
      shadows
      dpr={[1, 2]}
      camera={{ fov: 45, near: 0.1, far: 300, position: [0, 14, 21] }}
    >
      {activeZone ? (
        <Suspense fallback={null}>
          <ZoneScene zoneId={activeZone} />
        </Suspense>
      ) : (
        <Suspense fallback={null}>
          <World />
          <ReadySignal />
        </Suspense>
      )}
    </Canvas>
  )
}
