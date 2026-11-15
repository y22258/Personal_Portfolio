import { useState } from 'react'
import { Float, Html, useCursor } from '@react-three/drei'
import { tokens } from '../design/tokens'
import { profile } from '../content/profile'
import { zoneById } from '../content/zones'
import { ZoneStage } from './ZoneStage'

const zone = zoneById.contact

/** A mailbox with floating tokens — one per contact channel. Click to open. */
export default function ContactScene() {
  const links = [{ label: 'Email', url: `mailto:${profile.contact.email}` }, ...profile.contact.links]

  return (
    <ZoneStage zone={zone} camera={[0, 3, 9]} target={[0, 1.6, 0]}>
      <Mailbox />
      {links.map((link, i) => {
        const a = (i / links.length) * Math.PI * 2 - Math.PI / 2
        return (
          <Float key={link.label} speed={2} floatIntensity={0.6} rotationIntensity={0.3}>
            <LinkToken label={link.label} url={link.url} position={[Math.cos(a) * 3.2, 2.2, Math.sin(a) * 3.2]} />
          </Float>
        )
      })}
    </ZoneStage>
  )
}

function Mailbox() {
  return (
    <group>
      <mesh position={[0, 0.6, 0]} castShadow>
        <boxGeometry args={[0.2, 1.2, 0.2]} />
        <meshStandardMaterial color={tokens.color.vehicleTrim} />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <boxGeometry args={[0.9, 0.6, 1.3]} />
        <meshStandardMaterial color={zone.color} />
      </mesh>
      <mesh position={[0, 1.8, 0]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.45, 0.45, 1.3, 24, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color={zone.color} />
      </mesh>
      <mesh position={[0.5, 2, -0.3]} castShadow>
        <boxGeometry args={[0.05, 0.5, 0.3]} />
        <meshStandardMaterial color={tokens.color.primary} />
      </mesh>
    </group>
  )
}

function LinkToken({ label, url, position }: { label: string; url: string; position: [number, number, number] }) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)

  return (
    <group position={position}>
      <mesh
        rotation-x={Math.PI / 2}
        scale={hovered ? 1.2 : 1}
        castShadow
        onClick={(e) => {
          e.stopPropagation()
          window.open(url, '_blank', 'noopener')
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <cylinderGeometry args={[0.55, 0.55, 0.12, 32]} />
        <meshStandardMaterial color="#ffffff" emissive={zone.color} emissiveIntensity={hovered ? 0.7 : 0.25} />
      </mesh>
      <Html center position={[0, -0.85, 0]} zIndexRange={[10, 0]}>
        <span className="scene-tag">{label}</span>
      </Html>
    </group>
  )
}
