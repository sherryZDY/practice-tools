// 二胡乐理数据 + WebAudio 音色合成

// 标准音：老师要求 A4 = 442 Hz（民乐教学常用；要改回国际通用的 440，改下面这一个数即可）
export const BASE_A4 = 442
// 所有频率都由标准音推导，比例保持不变
export const PITCH_RATIO = BASE_A4 / 440
export const INNER_OPEN_FREQ = 293.66 * PITCH_RATIO // D4
export const OUTER_OPEN_FREQ = BASE_A4              // A4

export interface KeyDef {
  id: string
  name: string        // D调
  xianfa: string      // 1 5 弦
  innerDegree: number // 内弦空弦唱名 1-7
  outerDegree: number // 外弦空弦唱名 1-7
}

export const KEYS: KeyDef[] = [
  { id: 'D', name: 'D 调', xianfa: '1 5 弦', innerDegree: 1, outerDegree: 5 },
  { id: 'G', name: 'G 调', xianfa: '5 2 弦', innerDegree: 5, outerDegree: 2 },
  { id: 'F', name: 'F 调', xianfa: '6 3 弦', innerDegree: 6, outerDegree: 3 },
  { id: 'C', name: 'C 调', xianfa: '2 6 弦', innerDegree: 2, outerDegree: 6 },
  { id: 'Bb', name: '♭B 调', xianfa: '3 7 弦', innerDegree: 3, outerDegree: 7 },
]

const SCALE_SEMIS = [0, 2, 4, 5, 7, 9, 11] // do re mi fa sol la si
const FINGER_NAMES = ['空弦', '一指', '二指', '三指', '四指']

export interface FingerNote {
  degree: number   // 1-7
  octave: number   // 0 = 中音, 1 = 高音(上面一点)
  semisFromOpen: number
  finger: number   // 0 空弦, 1-4 手指
  fingerName: string
  freq: number
  ratio: number    // 按弦位置占弦长比例 (0 = 千斤处)
  halfStepAbove: boolean // 与上一个音是半音关系（手指要并拢）
}

function scaleIndexToSemis(idx: number): number {
  const oct = Math.floor(idx / 7)
  const deg = idx % 7
  return oct * 12 + SCALE_SEMIS[deg]
}

// 计算某调第一把位两条弦上的音与指法
export function firstPosition(key: KeyDef): { inner: FingerNote[]; outer: FingerNote[] } {
  const build = (openDegree: number, openFreq: number): FingerNote[] => {
    const startIdx = openDegree - 1 // scale index（第 0 组八度）
    const startSemis = scaleIndexToSemis(startIdx)
    const notes: FingerNote[] = []
    let idx = startIdx
    let finger = 0
    while (true) {
      const semis = scaleIndexToSemis(idx) - startSemis
      if (semis > 7) break // 第一把位最多到纯五度
      const deg = (idx % 7) + 1
      const oct = Math.floor(idx / 7)
      notes.push({
        degree: deg,
        octave: oct,
        semisFromOpen: semis,
        finger,
        fingerName: FINGER_NAMES[finger],
        freq: openFreq * Math.pow(2, semis / 12),
        ratio: 1 - Math.pow(2, -semis / 12),
        halfStepAbove: notes.length > 0 && semis - notes[notes.length - 1].semisFromOpen === 1,
      })
      idx++
      finger++
      if (finger > 4) break
    }
    return notes
  }
  return { inner: build(key.innerDegree, INNER_OPEN_FREQ), outer: build(key.outerDegree, OUTER_OPEN_FREQ) }
}

// ---------- 音色合成（模拟二胡的柔和参考音） ----------
let ctx: AudioContext | null = null
export function getAudioCtx(): AudioContext {
  if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function playErhuTone(freq: number, duration = 1.2, when = 0): void {
  const ac = getAudioCtx()
  const t0 = ac.currentTime + when
  const master = ac.createGain()
  master.gain.setValueAtTime(0.0001, t0)
  master.gain.exponentialRampToValueAtTime(0.32, t0 + 0.06)
  master.gain.setValueAtTime(0.32, t0 + Math.max(0.06, duration - 0.15))
  master.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)

  const lp = ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 2200
  lp.Q.value = 0.8
  master.connect(lp).connect(ac.destination)

  // 揉弦颤音
  const lfo = ac.createOscillator()
  lfo.frequency.value = 5.2
  const lfoGain = ac.createGain()
  lfoGain.gain.setValueAtTime(0.0001, t0)
  lfoGain.gain.linearRampToValueAtTime(freq * 0.006, t0 + 0.35)
  lfo.connect(lfoGain)
  lfo.start(t0)
  lfo.stop(t0 + duration + 0.1)

  for (const det of [0, 1.5]) {
    const osc = ac.createOscillator()
    osc.type = det === 0 ? 'sawtooth' : 'triangle'
    osc.frequency.value = freq
    osc.detune.value = det
    lfoGain.connect(osc.detune)
    const g = ac.createGain()
    g.gain.value = det === 0 ? 0.5 : 0.5
    osc.connect(g).connect(master)
    osc.start(t0)
    osc.stop(t0 + duration + 0.1)
  }
}

// 节拍器打点声
export function playClick(accent: boolean, when: number): void {
  const ac = getAudioCtx()
  const osc = ac.createOscillator()
  osc.type = 'square'
  osc.frequency.value = accent ? 1568 : 1046
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, when)
  g.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.3, when + 0.002)
  g.gain.exponentialRampToValueAtTime(0.0001, when + (accent ? 0.12 : 0.08))
  const lp = ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 4000
  osc.connect(lp)
  lp.connect(g)
  g.connect(ac.destination)
  osc.start(when)
  osc.stop(when + 0.15)
}
