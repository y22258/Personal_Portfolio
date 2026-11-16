/**
 * Background music, one track per character, following the current character.
 * A recorded track at src/content/music/<book|coffee|dance|gear>.<mp3|m4a|ogg|opus|webm|wav> is used
 * when present (looped, cross-faded on character change); otherwise that character falls back to
 * a small synthesized loop. The synth uses a 16-step sequencer that schedules notes a little ahead
 * on the Web Audio clock (the standard look-ahead pattern), so timing stays tight even if the page
 * stutters. Browsers only allow sound after a click or key press, so it starts then.
 */
import type { HeroKey } from '../content/constants'
import { pick, type Loc } from '../i18n'

/** Optional per-track info in src/content/music/music.json, keyed by character. */
interface TrackMeta {
  title?: Loc | string
  credit?: string
  /** Tempo of the recording, so the dancer can lock on its beat. */
  bpm?: number
  /** Seconds before the first beat. */
  offset?: number
}

const FILES = import.meta.glob<string>('../content/music/*.{mp3,m4a,ogg,opus,webm,wav}', { eager: true, query: '?url', import: 'default' })
const META = (Object.values(
  import.meta.glob<Partial<Record<HeroKey, TrackMeta>>>('../content/music/music.json', { eager: true, import: 'default' }),
)[0] ?? {}) as Partial<Record<HeroKey, TrackMeta>>

interface Style {
  bpm: number
  /** Swing as a fraction of a 16th. */
  sw: number
  ch: number[][]
  kick: string
  snare: string
  hat: string
}

const MUS: Record<HeroKey, Style> = {
  book: { bpm: 72, sw: 0, ch: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], kick: '................', snare: '................', hat: '................' },
  coffee: { bpm: 80, sw: 0.22, ch: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]], kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  dance: { bpm: 120, sw: 0.12, ch: [[64, 68, 71, 74], [64, 68, 71, 74], [69, 73, 76, 79], [71, 75, 78, 81]], kick: 'x..x..x...x..x..', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx' },
  gear: { bpm: 112, sw: 0, ch: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]], kick: 'x...x...x...x...', snare: '........x.......', hat: '..x...x...x...x.' },
}

const VOL_KEY = 'bookstreet-vol'

/** Recorded track URL per character, from the files present at build time. */
const TRACKS: Partial<Record<HeroKey, string>> = {}
for (const [path, url] of Object.entries(FILES)) {
  const name = path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'))
  if (name in MUS && !TRACKS[name as HeroKey]) TRACKS[name as HeroKey] = url
}

interface Player {
  el: HTMLAudioElement
  gain: GainNode
}
const PLAYERS = new Map<HeroKey, Player>()

const MU = {
  ctx: null as AudioContext | null,
  out: null as GainNode | null,
  noise: null as AudioBuffer | null,
  on: false,
  vol: 0.4,
  muted: false,
  step: 0,
  next: 0,
  t0: 0,
  style: null as HeroKey | null,
  timer: 0,
  current: 'book' as HeroKey,
}

const mHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function tone(f: number, t: number, d: number, type: OscillatorType, g: number, cut = 0, det = 0) {
  const c = MU.ctx!
  const o = c.createOscillator()
  const a = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (det) o.detune.setValueAtTime(det, t)
  a.gain.setValueAtTime(0.0001, t)
  a.gain.exponentialRampToValueAtTime(g, t + 0.012)
  a.gain.exponentialRampToValueAtTime(0.0001, t + d)
  let n: AudioNode = o
  if (cut) {
    const fl = c.createBiquadFilter()
    fl.type = 'lowpass'
    fl.frequency.setValueAtTime(cut, t)
    o.connect(fl)
    n = fl
  }
  n.connect(a)
  a.connect(MU.out!)
  o.start(t)
  o.stop(t + d + 0.05)
}

function noise(t: number, d: number, g: number, hp: number) {
  const c = MU.ctx!
  if (!MU.noise) {
    MU.noise = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate)
    const ch = MU.noise.getChannelData(0)
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1
  }
  const s = c.createBufferSource()
  const a = c.createGain()
  const f = c.createBiquadFilter()
  s.buffer = MU.noise
  f.type = 'highpass'
  f.frequency.value = hp
  a.gain.setValueAtTime(g, t)
  a.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f)
  f.connect(a)
  a.connect(MU.out!)
  s.start(t)
  s.stop(t + d + 0.02)
}

function kick(t: number, g: number) {
  const c = MU.ctx!
  const o = c.createOscillator()
  const a = c.createGain()
  o.frequency.setValueAtTime(140, t)
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12)
  a.gain.setValueAtTime(g, t)
  a.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
  o.connect(a)
  a.connect(MU.out!)
  o.start(t)
  o.stop(t + 0.25)
}

/** n = step 0..63 over four bars; sd = one 16th in seconds. */
function playStep(key: HeroKey, n: number, t: number, sd: number) {
  const S = MUS[key]
  const bar = Math.floor(n / 16) % 4
  const i = n % 16
  const ch = S.ch[bar]
  if (S.kick[i] === 'x') kick(t, key === 'coffee' ? 0.5 : 0.7)
  if (S.snare[i] === 'x') noise(t, key === 'coffee' ? 0.12 : 0.16, key === 'coffee' ? 0.16 : 0.3, 1500)
  if (S.hat[i] === 'x') noise(t, 0.04, (i % 4 === 2 ? 0.1 : 0.05) * (key === 'coffee' ? 0.7 : 1), 7000)
  if (key === 'book') {
    // Slow broken chords, a soft bass note under each bar.
    if (i === 0) tone(mHz(ch[0] - 24), t, sd * 15, 'sine', 0.22)
    if (i % 2 === 0) {
      const o = [0, 1, 2, 3, 2, 1, 2, 3][i / 2]
      tone(mHz(ch[o] + (i >= 8 ? 12 : 0)), t, sd * 6, 'triangle', 0.13, 2600)
    }
    if (i === 12 && bar % 2 === 1) tone(mHz(ch[3] + 12), t, sd * 8, 'sine', 0.07)
  }
  if (key === 'coffee') {
    // Mellow electric-piano chords, lazy bass.
    if (i === 0 || i === 7)
      ch.forEach((m, k) => {
        tone(mHz(m), t + k * 0.012, sd * (i ? 7 : 6), 'sine', 0.07, 0, 6)
        tone(mHz(m), t + k * 0.012, sd * 3, 'triangle', 0.035, 1800, -6)
      })
    if (i === 0 || i === 6 || i === 10) tone(mHz(ch[0] - 24 + (i === 10 ? 7 : 0)), t, sd * 3.5, 'sine', 0.28)
    if (i === 14 && bar === 3) tone(mHz(ch[2] + 12), t, sd * 2, 'triangle', 0.07, 2400)
  }
  if (key === 'dance') {
    // Funk: syncopated bass, short chord stabs off the beat.
    const bp = [0, -1, -1, 0, -1, -1, 7, -1, 10, -1, 0, -1, -1, 12, -1, 10][i]
    if (bp >= 0) tone(mHz(ch[0] - 24 + bp), t, sd * 1.4, 'sawtooth', 0.2, 520)
    if (i === 2 || i === 5 || i === 10 || i === 13) ch.forEach((m) => tone(mHz(m), t, sd * 0.8, 'square', 0.035, 2200))
    if (i === 12) noise(t, 0.09, 0.14, 2400) // hand clap with the snare
  }
  if (key === 'gear') {
    // Steady 16th arpeggio with a filter that opens and closes over the loop.
    const cut = 700 + 1500 * (0.5 - 0.5 * Math.cos((n / 64) * Math.PI * 2))
    tone(mHz(ch[[0, 1, 2, 3, 2, 1][i % 6]] + (i % 8 >= 4 ? 12 : 0)), t, sd * 1.1, 'sawtooth', 0.07, cut)
    if (i % 4 === 0) tone(mHz(ch[0] - 24), t, sd * 2.5, 'square', 0.12, 380)
    if (i === 0) ch.forEach((m) => tone(mHz(m), t, sd * 14, 'sine', 0.035))
  }
}

/** The recorded track's player for a character, created on first use. */
function player(key: HeroKey): Player | null {
  const c = MU.ctx
  const url = TRACKS[key]
  if (!c || !url || !MU.out) return null
  let p = PLAYERS.get(key)
  if (!p) {
    const el = new Audio(url)
    el.loop = true
    el.preload = 'auto'
    const gain = c.createGain()
    gain.gain.value = 0
    c.createMediaElementSource(el).connect(gain)
    gain.connect(MU.out)
    p = { el, gain }
    PLAYERS.set(key, p)
  }
  return p
}

/** Fade the current character's track in and every other track out (and pause it once silent). */
function syncTracks() {
  const c = MU.ctx
  if (!MU.on || !c) return
  const live = document.hidden ? null : MU.current
  for (const [key, p] of PLAYERS) {
    if (key === live) continue
    p.gain.gain.setTargetAtTime(0, c.currentTime, 0.15)
    window.setTimeout(() => {
      if (key !== (document.hidden ? null : MU.current)) p.el.pause()
    }, 800)
  }
  const p = live ? player(live) : null
  if (!p) return
  p.gain.gain.setTargetAtTime(0.8, c.currentTime, 0.2)
  if (p.el.paused) p.el.play().catch(() => {})
}

function tick() {
  const c = MU.ctx
  if (!MU.on || !c) return
  const key = MU.current
  if (key !== MU.style) {
    MU.style = key
    MU.step = 0
    MU.next = c.currentTime + 0.12
    MU.t0 = MU.next
  }
  if (TRACKS[key]) return // a recorded track is playing instead of the synth
  const S = MUS[key]
  const sd = 60 / S.bpm / 4
  while (MU.next < c.currentTime + 0.25) {
    const sw = MU.step % 2 ? S.sw * sd : 0
    playStep(key, MU.step % 64, MU.next + sw, sd)
    MU.step++
    MU.next += sd
  }
}

function apply() {
  if (MU.out && MU.ctx) MU.out.gain.setTargetAtTime(MU.muted ? 0 : MU.vol * MU.vol * 1.6, MU.ctx.currentTime, 0.05)
  try {
    localStorage.setItem(VOL_KEY, JSON.stringify({ v: MU.vol, m: MU.muted }))
  } catch {
    /* storage may be unavailable (private mode) */
  }
}

/** Start (or resume) the audio context. Safe to call on every user gesture. */
export function startMusic() {
  if (MU.on) {
    if (MU.ctx?.state === 'suspended') MU.ctx.resume()
    return
  }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return
  try {
    MU.ctx = new AC()
    const comp = MU.ctx.createDynamicsCompressor()
    MU.out = MU.ctx.createGain()
    MU.out.gain.value = 0
    MU.out.connect(comp)
    comp.connect(MU.ctx.destination)
    MU.on = true
    MU.style = null
    apply()
    MU.timer = window.setInterval(tick, 60)
    tick()
    syncTracks()
  } catch {
    MU.on = false
  }
}

export function setMusicStyle(key: HeroKey) {
  MU.current = key
  syncTracks()
}

/** Title and credit of the recorded track for a character, if music.json describes one. */
export function trackInfo(key: HeroKey): { title: string; credit: string } | null {
  const m = META[key]
  if (!TRACKS[key] || !m || (!m.title && !m.credit)) return null
  return { title: pick(m.title), credit: m.credit ?? '' }
}

export function getVolume() {
  return { vol: MU.vol, muted: MU.muted }
}

export function setVolume(vol: number) {
  MU.vol = Math.max(0, Math.min(1, vol))
  if (MU.vol > 0) MU.muted = false
  startMusic()
  apply()
}

export function toggleMute() {
  MU.muted = !MU.muted
  if (!MU.muted && MU.vol === 0) MU.vol = 0.4
  startMusic()
  apply()
  return getVolume()
}

/** Seconds since the given style's loop started, if that style is audibly playing (for dancing on the beat). */
export function musicBeatTime(style: HeroKey): number | null {
  const c = MU.ctx
  if (!MU.on || !c || c.state !== 'running' || MU.style !== style) return null
  if (TRACKS[style]) {
    // Recorded track: scale its clock so one beat lines up with the dancer's 120 bpm lock.
    const p = PLAYERS.get(style)
    const bpm = META[style]?.bpm
    if (!p || p.el.paused || !bpm) return null
    return Math.max(0, p.el.currentTime - (META[style]?.offset ?? 0)) * (bpm / 120)
  }
  return Math.max(0, c.currentTime - MU.t0)
}

export function initMusic() {
  try {
    const sv = JSON.parse(localStorage.getItem(VOL_KEY) || 'null')
    if (sv && typeof sv.v === 'number') {
      MU.vol = Math.max(0, Math.min(1, sv.v))
      MU.muted = !!sv.m
    }
  } catch {
    /* ignore */
  }
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, startMusic, { passive: true })
  document.addEventListener('visibilitychange', () => {
    if (MU.ctx) void (document.hidden ? MU.ctx.suspend() : MU.ctx.resume())
    syncTracks()
  })
  if (import.meta.env.DEV) Object.assign(window, { __music: { MU, PLAYERS, TRACKS } })
}
