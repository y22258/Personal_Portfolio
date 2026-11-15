import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { tokens } from '../design/tokens'
import { profile } from '../content/profile'

const W = 1024
const H = 320

function draw(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = tokens.color.ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 150px ${tokens.font.display}`
  ctx.fillText(profile.name, W / 2, H * 0.4)
  ctx.globalAlpha = 0.55
  ctx.font = `500 54px ${tokens.font.body}`
  ctx.fillText(profile.role, W / 2, H * 0.82)
  ctx.globalAlpha = 1
}

/**
 * Your name painted onto the plaza. Rendered to a canvas texture (not drei <Text>)
 * so CJK glyphs use the page's web font without shipping a separate font file,
 * and so the car correctly drives over it.
 */
export function GroundSign({ position }: { position: [number, number, number] }) {
  const { texture, ctx } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')!
    draw(ctx)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    return { texture, ctx }
  }, [])

  // Redraw once the web fonts have arrived.
  useEffect(() => {
    document.fonts.ready.then(() => {
      draw(ctx)
      texture.needsUpdate = true
    })
    return () => texture.dispose()
  }, [ctx, texture])

  return (
    <mesh position={position} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[12, 12 * (H / W)]} />
      <meshStandardMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  )
}
