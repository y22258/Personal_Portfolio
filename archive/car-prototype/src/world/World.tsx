import { Physics } from '@react-three/rapier'
import { tokens } from '../design/tokens'
import { useGameStore } from '../store/useGameStore'
import { isDebugMode } from '../utils/webgl'
import { FollowCamera } from './FollowCamera'
import { Ground } from './Ground'
import { Lights } from './Lights'
import { Props } from './Props'
import { Vehicle } from './vehicle/Vehicle'
import { ZonePads } from './zones/ZonePads'

/** The open driving world. Unmounted while a zone interior is shown. */
export function World() {
  const spawnKey = useGameStore((s) => s.spawnKey)

  return (
    <>
      <color attach="background" args={[tokens.color.sky]} />
      <fog attach="fog" args={[tokens.color.sky, 40, 95]} />
      <Lights />
      <Physics gravity={[0, -20, 0]} debug={isDebugMode}>
        <Ground />
        <Props />
        <Vehicle key={spawnKey} />
      </Physics>
      <ZonePads />
      <FollowCamera />
    </>
  )
}
