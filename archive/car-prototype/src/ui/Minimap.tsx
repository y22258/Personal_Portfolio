import { useEffect, useRef } from 'react'
import { WORLD_HALF_SIZE, zones } from '../content/zones'
import { vehicleState } from '../world/vehicle/vehicleState'

const SIZE = 132
const scale = SIZE / 2 / WORLD_HALF_SIZE
const toMap = (v: number) => SIZE / 2 + v * scale

/** Tiny top-down map. The car marker is moved with rAF, not React state. */
export function Minimap() {
  const car = useRef<SVGGElement>(null)

  useEffect(() => {
    let frame = 0
    const tick = () => {
      const { position, heading } = vehicleState
      const deg = (Math.atan2(heading.x, -heading.z) * 180) / Math.PI
      car.current?.setAttribute('transform', `translate(${toMap(position.x)} ${toMap(position.z)}) rotate(${deg})`)
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <svg className="minimap" width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden>
      <rect x={0} y={0} width={SIZE} height={SIZE} rx={16} className="minimap__bg" />
      {zones.map((z) => (
        <line
          key={`road-${z.id}`}
          x1={SIZE / 2}
          y1={SIZE / 2}
          x2={toMap(z.position[0])}
          y2={toMap(z.position[2])}
          className="minimap__road"
        />
      ))}
      {zones.map((z) => (
        <circle key={z.id} cx={toMap(z.position[0])} cy={toMap(z.position[2])} r={z.radius * scale + 2} fill={z.color} />
      ))}
      <g ref={car}>
        <path d="M0 -6 L4.5 5 L0 3 L-4.5 5 Z" className="minimap__car" />
      </g>
    </svg>
  )
}
