/** Pixel art: the 8×8 interest icons and the backpack's looping 32×32 animations (the one place pixel style stays). */
import { ICONS, PAL } from '../content/constants'

export function PixelIcon({ name, size }: { name: string; size: number }) {
  const rows = ICONS[name] ?? ICONS.book
  return (
    <svg viewBox="0 0 8 8" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => (c === '.' ? null : <rect key={x + ',' + y} x={x} y={y} width={1} height={1} fill={PAL[c]} />)),
      )}
    </svg>
  )
}

export const PS = 4
export const PG = 32
type Ctx = CanvasRenderingContext2D

function px(ctx: Ctx, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = c
  ctx.fillRect(Math.round(x) * PS, Math.round(y) * PS, w * PS, h * PS)
}

export const ANIM: Record<string, (ctx: Ctx, t: number) => void> = {
  book(ctx, t) {
    px(ctx, 0, 0, PG, PG, '#FFF1DE')
    px(ctx, 3, 24, 26, 3, '#8E3A2A')
    px(ctx, 3, 26, 26, 1, '#2B1D2E')
    px(ctx, 4, 12, 12, 13, '#2B1D2E')
    px(ctx, 16, 12, 12, 13, '#2B1D2E')
    px(ctx, 5, 13, 10, 11, '#F4EBDD')
    px(ctx, 17, 13, 10, 11, '#F4EBDD')
    for (let r = 0; r < 4; r++) {
      px(ctx, 6, 15 + r * 2, 8 - (r % 2) * 2, 1, '#B9A48E')
      px(ctx, 18, 15 + r * 2, 8 - ((r + 1) % 2) * 2, 1, '#B9A48E')
    }
    px(ctx, 15, 12, 2, 13, '#6E4426')
    const ph = (t % 1.8) / 1.8
    const c = Math.cos(ph * Math.PI)
    const w = Math.max(1, Math.round(10 * Math.abs(c)))
    const lift = Math.round(Math.sin(ph * Math.PI) * 3)
    if (c > 0) {
      px(ctx, 17, 13 - lift, w, 11, '#EFE3CF')
      px(ctx, 17 + w - 1, 13 - lift, 1, 11, '#2B1D2E')
    } else {
      px(ctx, 15 - w, 13 - lift, w, 11, '#EFE3CF')
      px(ctx, 15 - w, 13 - lift, 1, 11, '#2B1D2E')
    }
    if (Math.floor(t * 3) % 2) px(ctx, 25, 6, 1, 1, '#F2B33D')
    else px(ctx, 7, 7, 1, 1, '#F2B33D')
  },
  coffee(ctx, t) {
    px(ctx, 0, 0, PG, PG, '#F6E6D6')
    px(ctx, 5, 27, 22, 2, '#2B1D2E')
    px(ctx, 6, 26, 20, 1, '#C9B8A6')
    px(ctx, 8, 14, 15, 13, '#2B1D2E')
    px(ctx, 9, 15, 13, 11, '#F4EBDD')
    px(ctx, 9, 15, 13, 3, '#6E4426')
    px(ctx, 11, 16, 4, 1, '#8E5A3A')
    px(ctx, 23, 16, 4, 7, '#2B1D2E')
    px(ctx, 23, 18, 2, 3, '#F6E6D6')
    px(ctx, 10, 20, 2, 4, '#E8D6C0')
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.9 + i * 0.25 + k * 0.33) % 1
        const y = 12 - p * 11
        const x = 11 + k * 4 + Math.round(Math.sin(y * 0.7 + t * 2 + k) * 1.2)
        ctx.globalAlpha = 1 - p
        px(ctx, x, y, 1, 1, '#A89C90')
        ctx.globalAlpha = 1
      }
  },
  dance(ctx, t) {
    t = Math.max(0, t)
    px(ctx, 0, 0, PG, PG, '#F1E4F5')
    px(ctx, 0, 26, PG, 6, '#3A2A36')
    for (let i = 0; i < 8; i++) px(ctx, i * 4, 26, 2, 1, (i + Math.floor(t * 4)) % 2 ? '#9B6BB0' : '#F2B33D')
    const beat = Math.floor(t * 3.2) % 4
    const bob = Math.floor(t * 6.4) % 2
    const x = 14 + [0, 2, 0, -2][beat]
    const y = 8 + bob
    ctx.globalAlpha = 0.25
    px(ctx, x - 5, 25, 13, 1, '#2B1D2E')
    ctx.globalAlpha = 1
    px(ctx, x, y, 4, 4, '#F2C29B')
    px(ctx, x, y, 4, 1, '#4A2E22')
    px(ctx, x - 1, y + 1, 1, 2, '#F2B33D')
    px(ctx, x + 4, y + 1, 1, 2, '#F2B33D')
    px(ctx, x - 1, y + 4, 6, 6, '#9B6BB0')
    const arms = [
      [[-4, -1], [7, 3]],
      [[-4, 3], [7, -1]],
      [[-4, -2], [7, -2]],
      [[-3, 5], [6, 5]],
    ][beat]
    px(ctx, x + arms[0][0], y + 4 + arms[0][1], 3, 1, '#F2C29B')
    px(ctx, x + arms[1][0], y + 4 + arms[1][1], 3, 1, '#F2C29B')
    px(ctx, x + arms[0][0] + (arms[0][1] < 0 ? 0 : 2), y + 4 + Math.min(arms[0][1], 0), 1, Math.abs(arms[0][1]) + 1, '#9B6BB0')
    const legs = [
      [0, 4],
      [1, 3],
      [-1, 5],
      [0, 4],
    ][beat]
    px(ctx, x + legs[0], y + 10, 2, 6, '#3D4A6B')
    px(ctx, x + legs[1], y + 10, 2, 6 - (beat === 2 ? 2 : 0), '#3D4A6B')
    px(ctx, x + legs[0] - 1, y + 16, 3, 1, '#F4EBDD')
    px(ctx, x + legs[1], y + 16 - (beat === 2 ? 2 : 0), 3, 1, '#F4EBDD')
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.6 + i * 0.33) % 1
      const nx = 4 + i * 11 + Math.round(Math.sin(t * 2 + i) * 2)
      const ny = 20 - p * 18
      ctx.globalAlpha = 1 - p
      px(ctx, nx, ny, 2, 2, ['#D94F3D', '#3E7CB1', '#F2B33D'][i])
      px(ctx, nx + 1, ny - 3, 1, 3, '#2B1D2E')
      ctx.globalAlpha = 1
    }
  },
  gear(ctx, t) {
    px(ctx, 0, 0, PG, PG, '#ECE6F2')
    const cx = 14
    const cy = 15
    const a0 = t * 1.4
    for (let y = 0; y < PG; y++)
      for (let x = 0; x < PG; x++) {
        const dx = x + 0.5 - cx
        const dy = y + 0.5 - cy
        const r = Math.hypot(dx, dy)
        const a = Math.atan2(dy, dx) - a0
        const tooth = (((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4)) < Math.PI / 8
        const R = tooth ? 10 : 8
        if (r < R && r >= 3) {
          ctx.fillStyle = r > R - 1.2 ? '#B07A10' : dx + dy < 0 ? '#F7C65E' : '#F2B33D'
          ctx.fillRect(x * PS, y * PS, PS, PS)
        } else if (r < 3 && r >= 2) {
          ctx.fillStyle = '#B07A10'
          ctx.fillRect(x * PS, y * PS, PS, PS)
        }
      }
    px(ctx, 22, 23, 8, 2, '#2B1D2E')
    px(ctx, 20, 24, 3, 1, '#9B6BB0')
    px(ctx, 29, 22, 2, 1, '#C9D2DC')
    const sp = Math.floor(t * 8) % 4
    ;[
      [19, 22],
      [18, 25],
      [21, 21],
      [17, 23],
    ].forEach(([x, y], i) => {
      if ((i + sp) % 3 === 0) px(ctx, x, y, 1, 1, '#FFE7A8')
    })
  },
}
