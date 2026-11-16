/**
 * Media for each shop's work area. Drop a folder at src/content/media/<stationId>/ with a media.json
 * and its files; it is picked up at build time. The full contract is in docs/media-spec.md.
 */
import { LANG, localize, type Loc } from '../i18n'

export type MediaKind = 'diagram' | 'photo'

interface RawItem {
  file: string
  kind: MediaKind
  caption: Loc
  alt: Loc
}

export interface MediaItem {
  id: string
  kind: MediaKind
  caption: string
  alt: string
  /** Inline SVG markup, loaded on demand (diagrams). */
  svg?: () => Promise<string>
  /** URL of a raster image (photos). */
  url?: string
}

const metas = import.meta.glob<{ items: RawItem[] }>('./media/*/media.json', { eager: true, import: 'default' })
const svgs = import.meta.glob<string>('./media/*/*.svg', { query: '?raw', import: 'default' })
const imgs = import.meta.glob<string>('./media/*/*.{webp,jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' })

const EXTS = ['svg', 'webp', 'jpg', 'jpeg', 'png']

/** Find `<file>.<lang>.<ext>` first, then `<file>.<ext>`. */
function locate(dir: string, file: string): { path: string; ext: string } | null {
  for (const name of [`${file}.${LANG}`, file]) {
    for (const ext of EXTS) {
      const path = `${dir}/${name}.${ext}`
      if (ext === 'svg' ? path in svgs : path in imgs) return { path, ext }
    }
  }
  return null
}

/** Strip the XML prolog and refuse anything that could run code. */
function clean(svg: string, where: string): string {
  const s = svg.replace(/<\?xml[^>]*\?>/, '').replace(/<!DOCTYPE[^>]*>/i, '').trim()
  if (/<script|<foreignObject|\son\w+\s*=|javascript:|<style/i.test(s)) {
    console.error(`[media] ${where}: SVG contains <script>, <style>, <foreignObject> or event handlers; not shown.`)
    return ''
  }
  return s
}

const byStation = new Map<string, MediaItem[]>()
for (const [metaPath, meta] of Object.entries(metas)) {
  const dir = metaPath.slice(0, metaPath.lastIndexOf('/'))
  const station = dir.slice(dir.lastIndexOf('/') + 1)
  const list: MediaItem[] = []
  for (const raw of meta.items ?? []) {
    const hit = locate(dir, raw.file)
    if (!hit) {
      console.error(`[media] ${station}: no file found for "${raw.file}"`)
      continue
    }
    const loc = localize<{ caption: string; alt: string }>({ caption: raw.caption, alt: raw.alt })
    const item: MediaItem = { id: `${station}-${raw.file}`, kind: raw.kind, caption: loc.caption, alt: loc.alt }
    if (hit.ext === 'svg') {
      const load = svgs[hit.path]
      item.svg = () => load().then((s) => clean(s, hit.path))
    } else item.url = imgs[hit.path]
    list.push(item)
  }
  if (list.length) byStation.set(station, list)
}

export function mediaFor(stationId: string): MediaItem[] {
  return byStation.get(stationId) ?? []
}
