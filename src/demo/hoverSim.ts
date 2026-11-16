/**
 * Playable demo: grey-box autotune on a single-axis thrust-vectoring craft (DESIGN.md §6),
 * following the owner's PX4_autotune flow.
 *
 *   Plant:       ω̇ = K · u_act,   u̇_act = (u − u_act) / τm
 *   Controller:  attitude P → rate setpoint → rate PID (D on measured angular acceleration)
 *
 * Pure simulation, no DOM. It runs at a fixed 240 Hz no matter the display refresh rate, and
 * the error trace / identification log are sampled on simulation time — so the demo behaves
 * and identifies the same plant on a 30 fps phone and a 144 Hz monitor.
 */

import { T as tr } from '../i18n'

export const PLANT = { K: 1, tau: 0.08 }
const START = { ka: 5, p: 0.8, i: 0, d: 0 }
const SIM_HZ = 240
const OBS_HZ = 60
/** 6 s of error trace at OBS_HZ. */
export const HIST_LEN = 360

export type Gains = { ka: number; p: number; i: number; d: number }
export type Phase = 'hover' | 'excite' | 'fit' | 'design' | 'write' | 'verify'
export type StepState = 'idle' | 'on' | 'done'

export const PHASE_LABEL: Record<Phase, string> = {
  hover: tr('懸停推力偵測', 'hover-thrust detection'),
  excite: tr('激勵與響應監控', 'excitation'),
  fit: tr('系統辨識', 'system identification'),
  design: tr('極點配置', 'pole placement'),
  write: tr('寫入參數', 'writing gains'),
  verify: tr('驗證', 'verifying'),
}

/** Pole placement: three closed-loop poles at s = −1/λ (falls back to PI with a double pole when λ > 3τm). */
export function design(K: number, tau: number, lam: number): Gains {
  let P: number
  let I: number
  let D = (3 * tau / lam - 1) / K
  if (D < 0) {
    D = 0
    P = (2 * lam - 3 * tau) / (K * lam * lam)
    I = (lam - 2 * tau) / (K * lam * lam * lam)
  } else {
    P = (3 * tau) / (K * lam * lam)
    I = tau / (K * lam * lam * lam)
  }
  return { p: P, i: I, d: D, ka: 1 / (4 * 0.8 * 0.8 * lam) } // attitude P for damping ratio 0.8
}

interface LogRow {
  t: number
  u: number
  w: number
}

/** Fit Δω = K·∫(lag-filtered u) + bias·t by least squares, over a grid of τ. */
export function identify(log: LogRow[]) {
  let best: { K: number; tau: number; res: number } | null = null
  const t0 = log[0].t
  const w0 = log[0].w
  for (let tau = 0.02; tau <= 0.2001; tau += 0.005) {
    let uf = log[0].u
    let X = 0
    let sxx = 0
    let sxt = 0
    let stt = 0
    let sxy = 0
    let sty = 0
    const xs: number[] = []
    const ts: number[] = []
    const ys: number[] = []
    for (let n = 1; n < log.length; n++) {
      const dt = log[n].t - log[n - 1].t
      uf += ((log[n - 1].u - uf) / tau) * dt
      X += uf * dt
      const tt = log[n].t - t0
      const y = log[n].w - w0
      xs.push(X)
      ts.push(tt)
      ys.push(y)
      sxx += X * X
      sxt += X * tt
      stt += tt * tt
      sxy += X * y
      sty += tt * y
    }
    const det = sxx * stt - sxt * sxt || 1
    const K = (sxy * stt - sty * sxt) / det
    const bias = (sty * sxx - sxy * sxt) / det
    let res = 0
    for (let n = 0; n < xs.length; n++) {
      const e = ys[n] - K * xs[n] - bias * ts[n]
      res += e * e
    }
    if (!best || res < best.res) best = { K, tau, res }
  }
  return best!
}

export interface StepInfo {
  state: StepState
  text: string
}

/** One running instance of the demo. The UI reads its fields and calls its methods. */
export class HoverSim {
  // craft state
  th = 6
  w = 0
  ua = 0
  acc = 0
  integ = 0
  // command
  sp = 0
  off = 0
  ka = START.ka
  p = START.p
  i = START.i
  d = START.d
  // disturbances & bookkeeping
  gust = 0
  gustDir = 1
  gustAt: number | null = null
  peak = 0
  t = 0
  crashed = 0
  hist: number[] = []
  result = ''
  model: { K: number; tau: number } | null = null
  mult = 3
  steps: StepInfo[] = Array.from({ length: 5 }, () => ({ state: 'idle' as StepState, text: '' }))
  tune: {
    t: number
    phase: Phase
    from: Gains | null
    to: Gains | null
    rise: number | null
    v0: number
    vt: number
  } | null = null
  private log: LogRow[] = []
  private acc_t = 0
  private obsAcc = 0

  constructor() {
    this.reset(false)
  }

  get gains(): Gains {
    return { ka: this.ka, p: this.p, i: this.i, d: this.d }
  }

  reset(keepGains: boolean) {
    this.th = this.sp + 6
    this.w = this.ua = this.acc = this.integ = this.off = this.gust = this.t = this.peak = 0
    this.hist = []
    this.gustAt = null
    this.tune = null
    if (!keepGains) Object.assign(this, START)
  }

  setGain(k: keyof Gains, v: number) {
    if (this.tune) return
    this[k] = v
  }

  setLambda(mult: number) {
    if (!this.model || this.tune) return
    this.mult = mult
    Object.assign(this, design(this.model.K, this.model.tau, mult * this.model.tau))
    this.integ = 0
    this.result =
      'λ = ' +
      mult.toFixed(1) +
      tr(' × τm：', ' × τm: ') +
      (mult < 2.6
        ? tr('反應快，但留的餘裕比較少。', 'fast, with less margin to spare. ')
        : mult > 3.6
          ? tr('比較保守，反應慢一點。', 'more conservative, a little slower. ')
          : tr('保守的起點。', 'a conservative starting point. ')) +
      tr('四個增益都跟著重算了，吹一陣風看看。', 'All four gains were recomputed. Try a gust.')
  }

  blowGust() {
    if (this.tune) return
    this.gust = 0.22
    this.gustDir = Math.random() < 0.5 ? -1 : 1
    this.gustAt = this.t
    this.peak = 0
    this.result = ''
  }

  toggleSetpoint() {
    if (this.tune) return
    this.sp = this.sp ? 0 : 20
    this.integ = 0
    this.result = this.sp
      ? tr('目標改成 20°：機身要斜著停住。推力向量讓它可以這樣懸停。', 'Target is now 20°: the airframe has to hold still while tilted, which thrust vectoring makes possible.')
      : tr('目標回到 0°。', 'Target back to 0°.')
  }

  startTune() {
    if (this.tune) return
    Object.assign(this, START)
    this.th = this.sp
    this.w = this.ua = this.acc = this.integ = 0
    this.gustAt = null
    this.log = []
    this.tune = { t: 0, phase: 'hover', from: null, to: null, rise: null, v0: 0, vt: 0 }
    this.steps = Array.from({ length: 5 }, () => ({ state: 'idle' as StepState, text: '' }))
    this.stepUI(1, tr('懸停中…', 'hovering…'), 'on')
    this.result = tr('Autotune 啟動：先回到保守的起始參數，維持穩定懸停。', 'Autotune started: back to conservative starting gains, holding a steady hover.')
  }

  /** Advance by wall-clock dt (seconds); internally steps at a fixed rate. */
  advance(dt: number) {
    dt = Math.min(dt, 0.1)
    if (this.crashed > 0) this.crashed -= dt
    this.acc_t += dt
    const h = 1 / SIM_HZ
    while (this.acc_t >= h) {
      this.step(h)
      this.acc_t -= h
      this.obsAcc += h
      if (this.obsAcc >= 1 / OBS_HZ) {
        this.obsAcc -= 1 / OBS_HZ
        this.observe()
      }
    }
  }

  private stepUI(n: number, text: string | null, state?: StepState) {
    const s = this.steps[n - 1]
    this.steps = this.steps.map((x, k) => (k === n - 1 ? { state: state ?? s.state, text: text ?? s.text } : x))
  }

  private tuneTick(dt: number) {
    const T = this.tune!
    T.t += dt
    const t = T.t
    if (T.phase === 'hover' && t > 0.9) {
      T.phase = 'excite'
      this.stepUI(1, tr('基準點已記錄', 'trim point recorded'), 'done')
      this.stepUI(2, tr('打 doublet：±4°', 'doublet: ±4°'), 'on')
      this.result = tr('施加兩次 doublet 激勵，記錄機身響應。', 'Applying two doublets and recording the airframe response.')
    }
    if (T.phase === 'excite') {
      const u = (t - 0.9) % 1.2
      this.off = u < 0.25 ? 4 : u < 0.5 ? -4 : 0
      if (t > 3.3) {
        T.phase = 'fit'
        this.off = 0
        const m = identify(this.log)
        this.model = { K: m.K, tau: m.tau }
        this.stepUI(2, tr('兩組 doublet，共 ' + this.log.length + ' 筆資料', 'two doublets, ' + this.log.length + ' samples'), 'done')
        this.stepUI(3, tr('這台：', 'this one: ') + 'K = ' + m.K.toFixed(2) + tr('、', ', ') + 'τm = ' + Math.round(m.tau * 1000) + ' ms', 'on')
        this.result = tr('從資料回歸出機身的模型。', 'Fitting a model of the airframe to the data.')
      }
    }
    if (T.phase === 'fit' && t > 4.3) {
      T.phase = 'design'
      this.mult = 3
      const lam = this.mult * this.model!.tau
      T.to = design(this.model!.K, this.model!.tau, lam)
      T.from = this.gains
      this.stepUI(3, null, 'done')
      this.stepUI(
        4,
        'λ = 3 × τm = ' +
          Math.round(lam * 1000) +
          tr(' ms → 姿態 P ', ' ms → attitude P ') +
          T.to.ka.toFixed(2) +
          tr('、角速率 P ', ', rate P ') +
          T.to.p.toFixed(2) +
          tr('・I ', ' · I ') +
          T.to.i.toFixed(2) +
          tr('・D ', ' · D ') +
          T.to.d.toFixed(2),
        'on',
      )
      this.result = tr('用模型直接算出四個增益，先取保守的 λ = 3 × τm。', 'Computing all four gains straight from the model, starting with a conservative λ = 3 × τm.')
    }
    if (T.phase === 'design' && t > 5.3) {
      T.phase = 'write'
      this.stepUI(4, null, 'done')
      this.stepUI(5, tr('寫入參數…', 'writing gains…'), 'on')
    }
    if (T.phase === 'write') {
      const k = Math.min(1, (t - 5.3) / 0.9)
      for (const g of ['ka', 'p', 'i', 'd'] as const) this[g] = T.from![g] + (T.to![g] - T.from![g]) * k
      if (k >= 1) {
        T.phase = 'verify'
        T.v0 = this.th
        T.vt = t
        this.off = 4
        this.stepUI(5, tr('再次激勵，量測實際響應…', 'exciting again to measure the real response…'), 'on')
      }
    }
    if (T.phase === 'verify') {
      if (T.rise == null && this.th - T.v0 >= 0.632 * 4) T.rise = t - T.vt
      if (t - T.vt > 2.2) {
        this.off = 0
        const lam = this.mult * this.model!.tau
        const exp = 2 * lam
        const ratio = T.rise != null ? T.rise / exp : 9
        const ok = ratio > 0.5 && ratio < 2
        this.stepUI(
          5,
          tr('實測 ', 'measured ') +
            (T.rise != null ? Math.round(T.rise * 1000) + ' ms' : tr('太慢', 'too slow')) +
            tr('，設計值 ', ', designed ') +
            Math.round(exp * 1000) +
            tr(' ms，比值 ', ' ms, ratio ') +
            ratio.toFixed(2) +
            (ok ? tr(' → 符合設計', ' → matches the design') : tr(' → 偏離設計，回滾', ' → off design, rolling back')),
          'done',
        )
        this.tune = null
        this.result = tr('Autotune 完成。再吹一陣風看看；也可以拉「反應速度 λ」，一個旋鈕就換一整組參數。', 'Autotune done. Try another gust, or drag "Response speed λ": one knob swaps in a whole set of gains.')
      }
    }
  }

  private step(dt: number) {
    if (this.tune) this.tuneTick(dt)
    const rateSp = this.ka * (this.sp + this.off - this.th)
    const er = rateSp - this.w
    this.integ = Math.max(-80, Math.min(80, this.integ + er * dt))
    const cmd = Math.max(-400, Math.min(400, this.p * er + this.i * this.integ - this.d * this.acc))
    // Start logging while still in steady hover, so the filter state is known.
    if (this.tune && (this.tune.phase === 'excite' || (this.tune.phase === 'hover' && this.tune.t > 0.5))) this.log.push({ t: this.t, u: cmd, w: this.w })
    this.ua += ((cmd - this.ua) / PLANT.tau) * dt
    let dist = (Math.sin(this.t * 2.3) + Math.sin(this.t * 5.1 + 1)) * 0.5
    if (this.gust > 0) {
      dist += this.gustDir * 260
      this.gust -= dt
    }
    const wdot = PLANT.K * this.ua + dist
    this.acc += ((wdot - this.acc) / 0.02) * dt
    this.w += wdot * dt
    this.th += this.w * dt
    this.t += dt
    if (Math.abs(this.th - this.sp) > 75) {
      this.crashed = 1.2
      this.reset(true)
      this.result = tr('翻過去了。增益之間互相影響：姿態 P 太大、角速率 P 太小時，修正會越修越過頭。', 'It flipped. The gains interact: with attitude P too high and rate P too low, each correction overshoots the last.')
    }
    if (this.gustAt != null) this.peak = Math.max(this.peak, Math.abs(this.th - this.sp))
  }

  private observe() {
    this.hist.push(this.th - this.sp)
    if (this.hist.length > HIST_LEN) this.hist.shift()
    if (this.gustAt != null && !this.tune) {
      const tail = this.hist.slice(-45)
      if (this.t - this.gustAt > 0.9 && tail.every((v) => Math.abs(v) <= 1)) {
        this.result =
          tr('這陣風最大吹偏 ', 'The gust pushed it ') +
          this.peak.toFixed(1) +
          tr('°，', '° off; back within ±1° after ') +
          Math.max(0.1, this.t - this.gustAt - 0.75).toFixed(1) +
          tr(' 秒後回到 ±1° 內。', ' s. ') +
          (this.peak < 12
            ? tr('穩。', 'Steady.')
            : this.model
              ? tr('這是保守的設定。把「反應速度 λ」往左拉，會更快回穩。', 'This is the conservative setting. Drag "Response speed λ" left to settle faster.')
              : tr('還可以更好。', 'It can do better.'))
        this.gustAt = null
      } else if (this.t - this.gustAt > 6) {
        this.result = tr(
          '6 秒了還沒回到 ±1° 內（最大偏了 ' + this.peak.toFixed(1) + '°）。四個數字要一起配，或交給 Autotune。',
          'Still not within ±1° after 6 s (peak ' + this.peak.toFixed(1) + '°). The four numbers have to work together, or let Autotune do it.',
        )
        this.gustAt = null
      }
    }
  }
}
