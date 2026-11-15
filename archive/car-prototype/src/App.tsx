import { useKeyboardInput } from './input/useKeyboardInput'
import { ClassicView } from './ui/ClassicView'
import { Overlay } from './ui/Overlay'
import { isClassicMode } from './utils/webgl'
import { Canvas3D } from './world/Canvas3D'

function InteractiveApp() {
  useKeyboardInput()
  return (
    <>
      <Canvas3D />
      <Overlay />
    </>
  )
}

export default function App() {
  return isClassicMode ? <ClassicView /> : <InteractiveApp />
}
