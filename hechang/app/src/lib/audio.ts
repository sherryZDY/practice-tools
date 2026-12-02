// 共享音频引擎：示范音色（柔和"人声/钢琴"感）、节拍器、鼓励音效

let ctx: AudioContext | null = null

export function getCtx(): AudioContext {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export interface ToneHandle {
  stop: () => void
}

/**
 * 播放示范音：带轻微颤音的柔和音色（正弦 + 三角波泛音），
 * 接近合唱老师钢琴给音 / 人声示范的感觉。
 */
export function playTone(freq: number, durationSec = 1.2, opts: { volume?: number; vibrato?: boolean } = {}): ToneHandle {
  const ac = getCtx()
  const { volume = 0.32, vibrato = true } = opts
  const t = ac.currentTime

  const master = ac.createGain()
  master.gain.setValueAtTime(0.0001, t)
  master.gain.exponentialRampToValueAtTime(volume, t + 0.06)
  master.gain.setValueAtTime(volume, t + Math.max(0.06, durationSec - 0.15))
  master.gain.exponentialRampToValueAtTime(0.0001, t + durationSec)

  // 轻低通，去毛刺
  const lp = ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 2400
  master.connect(lp).connect(ac.destination)

  const partials: Array<[number, number]> = [
    [1, 1],
    [2, 0.28],
    [3, 0.1],
  ]
  const oscs: OscillatorNode[] = []
  for (const [mult, gainV] of partials) {
    const o = ac.createOscillator()
    o.type = mult === 1 ? 'triangle' : 'sine'
    o.frequency.value = freq * mult
    const g = ac.createGain()
    g.gain.value = gainV
    o.connect(g).connect(master)
    oscs.push(o)
  }

  // 轻微颤音（揉音感），0.12s 后渐入
  let lfo: OscillatorNode | null = null
  if (vibrato) {
    lfo = ac.createOscillator()
    lfo.frequency.value = 5.2
    const lfoGain = ac.createGain()
    lfoGain.gain.setValueAtTime(0, t)
    lfoGain.gain.linearRampToValueAtTime(freq * 0.006, t + 0.35)
    lfo.connect(lfoGain)
    for (const o of oscs) lfoGain.connect(o.frequency)
    lfo.start(t)
    lfo.stop(t + durationSec + 0.05)
  }

  for (const o of oscs) {
    o.start(t)
    o.stop(t + durationSec + 0.05)
  }

  return {
    stop: () => {
      try {
        const now = ac.currentTime
        master.gain.cancelScheduledValues(now)
        master.gain.setValueAtTime(master.gain.value, now)
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
        for (const o of oscs) o.stop(now + 0.12)
        lfo?.stop(now + 0.12)
      } catch {
        /* already stopped */
      }
    },
  }
}

/** 节拍器咔哒声：accent 为重拍 */
export function playClick(accent: boolean, when?: number): void {
  const ac = getCtx()
  const t = when ?? ac.currentTime
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = 'square'
  osc.frequency.value = accent ? 1568 : 1046.5
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.3, t + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)
  osc.connect(gain).connect(ac.destination)
  osc.start(t)
  osc.stop(t + 0.09)
}

/** 答对 / 打卡成功的鼓励琶音（do-mi-sol-do 上行） */
export function playCheer(): void {
  const ac = getCtx()
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((f, i) => {
    const t = ac.currentTime + i * 0.11
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = 'triangle'
    osc.frequency.value = f
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
    osc.connect(gain).connect(ac.destination)
    osc.start(t)
    osc.stop(t + 0.3)
  })
}
