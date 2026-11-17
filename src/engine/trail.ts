/**
 * The trail: s = distance from the start, heading toward -z. Chapters are
 * consecutive stretches of road; past the last one the trail runs on into fog forever.
 */
import { CHAPTERS, THEMES, chIdx } from '../content'

export const nCh = Math.max(1, CHAPTERS.length)

/** Length of each chapter's stretch: longer when it holds more shops (about 10 units of road per shop). */
export const SEG = CHAPTERS.map((_, i) => Math.max(24, 12 + 9.5 * THEMES.filter((t) => chIdx(t.chapterId) === i).length))
export const SEG_START: number[] = []
{
  let a = 10
  SEG.forEach((L, i) => {
    SEG_START[i] = a
    a += L
  })
}
export const KNOWN_END = SEG_START[nCh - 1] + SEG[nCh - 1]
export const FRONTIER = KNOWN_END + 14
export const SIDE_LIMIT = 46

export const pathX = (s: number) => 7 * Math.sin(s / 26) + 3 * Math.sin(s / 9.7 + 1.3)
export const pathSlope = (s: number) => (7 / 26) * Math.cos(s / 26) + (3 / 9.7) * Math.cos(s / 9.7 + 1.3)
export const sOf = (z: number) => -z

/** Chapter index at distance s; -1 before the first chapter, -2 in the fog. */
export function chapterAtS(s: number) {
  if (s < SEG_START[0]) return -1
  if (s >= KNOWN_END) return -2
  for (let i = nCh - 1; i >= 0; i--) if (s >= SEG_START[i]) return i
  return -1
}
