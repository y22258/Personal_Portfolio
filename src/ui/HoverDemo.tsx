/** UI for the autotune demo: craft + error trace on a canvas, four gain sliders, the five autotune steps. */
import { useEffect, useReducer, useRef, useState } from 'react'
import { HIST_LEN, HoverSim, PHASE_LABEL, type Gains } from '../demo/hoverSim'
import { T } from '../i18n'

const STEPS: [string, string][] = [
  [
    T('懸停推力偵測', 'Hover-thrust detection'),
    T(
      '穩定懸停數秒，記錄目前機身與電池在懸停時的馬達輸出，作為推力基準點。',
      'Hover steadily for a few seconds and record the motor output for this airframe and this battery: the thrust trim point.',
    ),
  ],
  [
    T('激勵與響應監控', 'Excitation & response monitoring'),
    T(
      '對每個軸施加 ±4° 的 doublet 激勵，同時監控機身響應。激勵幅度小，但足以觀察動態特性。',
      'Apply a ±4° doublet on each axis while monitoring the response. The excitation is small but enough to reveal the dynamics.',
    ),
  ],
  [
    T('系統辨識與建模', 'System identification & modeling'),
    T(
      '以控制器輸出與機身角速率進行回歸，辨識受控體增益 K 與馬達時間常數 τm。模型為 G(s) = K ∕ ( s·(τm·s + 1) )。',
      'Regress the airframe rate against the controller output to identify the plant gain K and the motor time constant τm. The model is G(s) = K ∕ ( s·(τm·s + 1) ).',
    ),
  ],
  [
    T('極點配置', 'Pole placement'),
    T(
      '不需試誤。指定閉迴路速度 λ，將三個極點配置在 −1∕λ，即可直接求得增益：P = 3τm∕(Kλ²)、I = τm∕(Kλ³)、D = (3τm∕λ − 1)∕K，外圈姿態 P = 1∕(4ζ²λ)。',
      'No trial and error. Choose the closed-loop speed λ, place all three poles at −1∕λ, and the gains follow directly: P = 3τm∕(Kλ²), I = τm∕(Kλ³), D = (3τm∕λ − 1)∕K, outer attitude P = 1∕(4ζ²λ).',
    ),
  ],
  [
    T('動態調參與驗證', 'In-flight tuning & verification'),
    T(
      '寫入參數後再次激勵，量測實際響應時間並與設計值比較：響應偏慢則提高增益，出現振盪則降低；表現變差時自動回滾至上一組參數。',
      'After writing the gains, excite the airframe again and compare the measured response time with the design: raise the gains if it is slow, lower them if it oscillates, and roll back to the previous set automatically if performance degrades.',
    ),
  ],
]

const WHY: [string, string][] = [
  [
    T('灰箱建模：', 'Grey-box modeling: '),
    T(
      '以剛體力學建立機身的物理結構，只從飛行資料辨識未知參數，完整流程約需 2 分鐘的飛行。',
      'The airframe physics is written down from rigid-body mechanics first, and only the unknown parameters are identified from flight data, so the whole process takes about 2 minutes of flying.',
    ),
  ],
  [
    T('實測反推 K：', 'Measured K: '),
    T(
      '新版 PX4 不再發布角速率環的輸出，因此以控制分配器模型從馬達訊號反推，回歸出控制器實際面對的增益。',
      'Newer PX4 no longer publishes the rate-loop output, so I reconstruct it from the motor signals through a model of the control allocator, and fit the gain the controller actually sees.',
    ),
  ],
  [
    T('單一參數調整：', 'A single tuning knob: '),
    T(
      '手動調參需同時調整四個互相影響的參數；完成辨識後只需指定閉迴路速度 λ，其餘由模型計算。執行 Autotune 後，可自行調整 λ 觀察差異。',
      'Tuning by hand means four interacting parameters. After identification you only set the closed-loop speed λ and the model computes the rest. Run Autotune above, then adjust λ to see the difference.',
    ),
  ],
  [
    T('數位分身：', 'Digital twin: '),
    T(
      '依辨識結果與使用者設定的機體重量、軸距，推算 Jxx、Jyy、Jzz 轉動慣量，產出可重複使用的機身模型。',
      'From the identified model and the weight and wheelbase the user enters, it derives the Jxx, Jyy and Jzz moments of inertia, leaving a reusable model of the airframe.',
    ),
  ],
  [
    T('三層安全機制：', 'Three layers of safety: '),
    T(
      '寫入前限制增益幅度與變化率；飛行中以 100 Hz 監控傾角、角速率與地理圍欄；表現變差時分三級回滾。',
      'Gains are clamped and rate-limited before writing; tilt, angular rate and geofence are monitored at 100 Hz in flight; if things get worse, it rolls back in three stages.',
    ),
  ],
]

const SLIDERS: { k: keyof Gains; label: string; max: number; step: number; dp: number }[] = [
  { k: 'ka', label: T('姿態 P', 'Attitude P'), max: 12, step: 0.1, dp: 1 },
  { k: 'p', label: T('角速率 P', 'Rate P'), max: 15, step: 0.1, dp: 2 },
  { k: 'i', label: T('角速率 I', 'Rate I'), max: 30, step: 0.1, dp: 2 },
  { k: 'd', label: T('角速率 D', 'Rate D'), max: 1.5, step: 0.01, dp: 2 },
]

export function HoverDemo({ explain }: { explain: boolean }) {
  const [sim] = useState(() => new HoverSim())
  const cv = useRef<HTMLCanvasElement>(null)
  // The sim mutates itself; re-render the controls ~10×/s so sliders and steps follow it.
  const [, bump] = useReducer((n: number) => n + 1, 0)

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let lastUi = 0
    const frame = (now: number) => {
      sim.advance((now - last) / 1000)
      last = now
      if (cv.current) draw(cv.current, sim)
      if (now - lastUi > 100) {
        lastUi = now
        bump()
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [sim])

  const act = (f: () => void) => () => {
    f()
    bump()
  }

  return (
    <div className="hv">
      <div className="hv-head">
        <b>{T('試試看：讓它在陣風裡穩住', 'Try it: keep it steady in a gust')}</b>
        <span>{T('簡化的 2D 示範・單軸', 'Simplified 2D demo · one axis')}</span>
      </div>
      <canvas
        ref={cv}
        width={640}
        height={250}
        role="img"
        aria-label={T('推力向量飛行器懸停模擬，右側是姿態誤差曲線', 'Thrust-vectoring aircraft hover simulation; attitude error trace on the right')}
      />
      {SLIDERS.map((s) => (
        <div key={s.k} className="hv-row">
          <label htmlFor={'hv-' + s.k}>
            {s.label}
            <output>{sim[s.k].toFixed(s.dp)}</output>
          </label>
          <input
            id={'hv-' + s.k}
            type="range"
            min={0}
            max={s.max}
            step={s.step}
            value={sim[s.k]}
            onChange={(e) => {
              sim.setGain(s.k, +e.target.value)
              bump()
            }}
          />
        </div>
      ))}
      {sim.model && (
        <div className="hv-row lam">
          <label htmlFor="hv-lam">
            {T('反應速度 λ', 'Response speed λ')}
            <output>
              {sim.mult.toFixed(1)} × τm = {Math.round(sim.mult * sim.model.tau * 1000)} ms
            </output>
          </label>
          <input
            id="hv-lam"
            type="range"
            min={1.9}
            max={5}
            step={0.1}
            value={sim.mult}
            onChange={(e) => {
              sim.setLambda(+e.target.value)
              bump()
            }}
          />
        </div>
      )}
      <div className="hv-acts">
        <button type="button" className="btn sm" onClick={act(() => sim.blowGust())}>
          {T('吹一陣風', 'Blow a gust')}
        </button>
        <button type="button" className="btn sm" onClick={act(() => sim.toggleSetpoint())}>
          {T('目標姿態：', 'Target attitude: ')}
          {sim.sp}°
        </button>
        <button type="button" className="btn sm primary" onClick={act(() => sim.startTune())}>
          {T('讓我的 Autotune 來', 'Let my Autotune do it')}
        </button>
      </div>
      <p className="hv-msg" role="status">
        {sim.result ||
          T(
            '這是飛控裡真正要調的四個數字。現在的參數會晃，拉拉看，或按「吹一陣風」。目標是讓誤差留在綠色的 ±1° 內。',
            'These are the four numbers you really tune in a flight controller. The current gains wobble: drag the sliders, or press "Blow a gust". The goal is to keep the error inside the green ±1° band.',
          )}
      </p>
      <ol className="hv-steps">
        {STEPS.map(([title, why], i) => (
          <li key={i} className={sim.steps[i].state === 'idle' ? '' : sim.steps[i].state}>
            <b>{title}</b>
            {explain && <span>{why}</span>}
            <em>{sim.steps[i].text}</em>
          </li>
        ))}
      </ol>
      {explain && (
        <div className="hv-why">
          <b>{T('與一般自動調參的差異', 'How this differs from typical autotuners')}</b>
          <ul>
            {WHY.map(([h, body]) => (
              <li key={h}>
                <b>{h}</b>
                {body}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function draw(cv: HTMLCanvasElement, s: HoverSim) {
  const c = cv.getContext('2d')!
  const W = cv.width
  const H = cv.height
  const LW = 330
  c.fillStyle = '#F6D7B0'
  c.fillRect(0, 0, LW, H)
  c.fillStyle = '#EBB48C'
  c.fillRect(0, 0, LW, 60)
  c.fillStyle = '#BFD79A'
  c.fillRect(0, H - 34, LW, 34)
  c.fillStyle = '#8E7A66'
  c.fillRect(0, H - 36, LW, 3)
  if (s.gust > 0) {
    c.strokeStyle = '#FFFFFF'
    c.lineWidth = 3
    for (let i = 0; i < 5; i++) {
      const y = 40 + i * 34
      const x0 = s.gustDir > 0 ? 10 + ((s.t * 300 + i * 40) % 120) : LW - 10 - ((s.t * 300 + i * 40) % 120)
      c.beginPath()
      c.moveTo(x0, y)
      c.lineTo(x0 + s.gustDir * 46, y)
      c.stroke()
    }
  }
  const cx = LW / 2
  const cy = 118
  // Target attitude (dashed).
  c.save()
  c.translate(cx, cy)
  c.rotate(((s.sp + s.off) * Math.PI) / 180)
  c.strokeStyle = 'rgba(43,29,46,.35)'
  c.setLineDash([6, 5])
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(-120, 0)
  c.lineTo(120, 0)
  c.stroke()
  c.restore()
  c.setLineDash([])
  // The craft with its two vectoring nozzles.
  c.save()
  c.translate(cx, cy + Math.sin(s.t * 3) * 2)
  c.rotate((s.th * Math.PI) / 180)
  const noz = Math.max(-0.5, Math.min(0.5, s.ua / 300))
  ;[-78, 78].forEach((x, i) => {
    c.save()
    c.translate(x, 6)
    c.rotate(noz)
    const fl = 18 + Math.random() * 10 + Math.min(20, (Math.abs(s.ua) / 12) * (Math.sign(s.ua) === (i ? -1 : 1) ? 1 : 0.3))
    c.fillStyle = '#F2B33D'
    c.fillRect(-8, 16, 16, fl)
    c.fillStyle = '#FFF1C4'
    c.fillRect(-4, 16, 8, fl * 0.6)
    c.fillStyle = '#2B1D2E'
    c.fillRect(-16, -12, 32, 28)
    c.fillStyle = '#5E6B7A'
    c.fillRect(-12, -8, 24, 20)
    c.restore()
  })
  c.fillStyle = '#2B1D2E'
  c.fillRect(-70, -9, 140, 18)
  c.fillStyle = '#C8553D'
  c.fillRect(-66, -5, 132, 10)
  c.fillStyle = '#2B1D2E'
  c.fillRect(-26, -24, 52, 22)
  c.fillStyle = '#7FBCD9'
  c.fillRect(-20, -20, 40, 12)
  c.restore()
  c.fillStyle = '#2B1D2E'
  c.font = '14px DotGothic16, "Noto Sans TC", sans-serif'
  c.textAlign = 'left'
  c.fillText(T('姿態 ', 'attitude ') + s.th.toFixed(1) + '°', 10, 22)
  if (s.tune) {
    c.fillStyle = '#22504A'
    c.fillText('Autotune' + T('：', ': ') + PHASE_LABEL[s.tune.phase], 10, H - 46)
  }
  if (s.crashed > 0) {
    c.fillStyle = 'rgba(200,85,61,.25)'
    c.fillRect(0, 0, LW, H)
  }
  // Error trace.
  const X0 = LW
  const CW = W - LW
  c.fillStyle = '#2B1D2E'
  c.fillRect(X0, 0, CW, H)
  const mid = H / 2
  const sc = 7
  c.fillStyle = 'rgba(126,194,154,.28)'
  c.fillRect(X0, mid - sc, CW, sc * 2)
  c.strokeStyle = '#6B5560'
  c.lineWidth = 1
  for (const v of [-10, 10]) {
    c.beginPath()
    c.moveTo(X0, mid - v * sc)
    c.lineTo(W, mid - v * sc)
    c.stroke()
  }
  c.strokeStyle = '#C9B8A6'
  c.setLineDash([4, 4])
  c.beginPath()
  c.moveTo(X0, mid)
  c.lineTo(W, mid)
  c.stroke()
  c.setLineDash([])
  c.strokeStyle = '#F2B33D'
  c.lineWidth = 2
  c.beginPath()
  s.hist.forEach((v, i) => {
    const x = X0 + 8 + (i * (CW - 16)) / HIST_LEN
    const y = Math.max(6, Math.min(H - 6, mid - v * sc))
    if (i) c.lineTo(x, y)
    else c.moveTo(x, y)
  })
  c.stroke()
  c.fillStyle = '#C9B8A6'
  c.font = '12px DotGothic16, "Noto Sans TC", sans-serif'
  c.fillText(T('姿態誤差（最近 6 秒）', 'attitude error (last 6 s)'), X0 + 10, 18)
  c.fillText('+10°', X0 + 10, mid - 10 * sc - 4)
  c.fillText('−10°', X0 + 10, mid + 10 * sc + 14)
  c.fillStyle = '#7EC29A'
  c.fillText('±1°', W - 34, mid - sc - 4)
}
