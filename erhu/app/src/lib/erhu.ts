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

// 把位定义：传统五把——上把（空弦起）、中把（一指在纯四度音位）、下把（八度）、
// 次下把（纯四度再下移）、最下把（两个八度）。手型按纯四度、纯五度交替下移。
// 中把及以下都是「四个手指完成五个音」：四指向下伸展多够一个音
export type PositionId = 1 | 2 | 3 | 4 | 5
export interface PositionDef {
  id: PositionId
  name: string   // 第一把位
  alias: string  // 上把
}
export const POSITIONS: PositionDef[] = [
  { id: 1, name: '第一把位', alias: '上把' },
  { id: 2, name: '第二把位', alias: '中把' },
  { id: 3, name: '第三把位', alias: '下把' },
  { id: 4, name: '第四把位', alias: '次下把' },
  { id: 5, name: '第五把位', alias: '最下把' },
]
// 各把位一指的手型框架（相对空弦向上的音级步数）：纯四度=3 步、八度=7 步、交替递进
// 对本表五个调（内外空弦音级 1/2/3/5/6/7，无 4），这些框架都正好落在调内音级上
const POSITION_FRAME_STEPS: Record<2 | 3 | 4 | 5, number> = { 2: 3, 3: 7, 4: 10, 5: 14 }

export interface FingerNote {
  degree: number   // 1-7
  octave: number   // 0 = 中音, 1 = 高音(上面一点), 2 = 倍高音
  semisFromOpen: number
  finger: number   // 0 空弦, 1-4 手指
  fingerName: string
  freq: number
  ratio: number    // 按弦位置占弦长比例 (0 = 千斤处)
  halfStepAbove: boolean // 与上一个音是半音关系（手指要并拢）
  extension?: boolean    // 四指向下伸展够到的音
}

function scaleIndexToSemis(idx: number): number {
  const oct = Math.floor(idx / 7)
  const deg = idx % 7
  return oct * 12 + SCALE_SEMIS[deg]
}

// 计算某调某把位一条弦上的音与指法
export function positionNotes(key: KeyDef, string: 'inner' | 'outer', pos: PositionId): FingerNote[] {
  const openDegree = string === 'inner' ? key.innerDegree : key.outerDegree
  const openFreq = string === 'inner' ? INNER_OPEN_FREQ : OUTER_OPEN_FREQ
  const openIdx = openDegree - 1
  const openSemis = scaleIndexToSemis(openIdx)

  const make = (idx: number, finger: number, prevSemis: number | null, extension = false): FingerNote => {
    const semis = scaleIndexToSemis(idx) - openSemis
    return {
      degree: (idx % 7) + 1,
      octave: Math.floor(idx / 7),
      semisFromOpen: semis,
      finger,
      fingerName: FINGER_NAMES[finger],
      freq: openFreq * Math.pow(2, semis / 12),
      ratio: 1 - Math.pow(2, -semis / 12),
      halfStepAbove: prevSemis !== null && semis - prevSemis === 1,
      extension,
    }
  }

  if (pos === 1) {
    // 上把：空弦 + 最多四指（到纯五度）
    const notes: FingerNote[] = []
    let idx = openIdx
    let finger = 0
    while (finger <= 4) {
      const semis = scaleIndexToSemis(idx) - openSemis
      if (semis > 7) break
      notes.push(make(idx, finger, notes.length ? notes[notes.length - 1].semisFromOpen : null))
      idx++
      finger++
    }
    return notes
  }

  // 中把（一指在纯四度音位）/ 下把（一指在八度音位）/ 次下把 / 最下把：四指 + 四指伸展音
  const startIdx = openIdx + POSITION_FRAME_STEPS[pos]
  const notes: FingerNote[] = []
  for (let f = 1; f <= 4; f++) {
    const idx = startIdx + (f - 1)
    notes.push(make(idx, f, notes.length ? notes[notes.length - 1].semisFromOpen : null))
  }
  // 四指向下伸展，再多够一个音级
  notes.push(make(startIdx + 4, 4, notes[notes.length - 1].semisFromOpen, true))
  return notes
}

// 整条音阶（跨全部把位，从低到高去重），用于音阶演奏
export interface ScaleStep {
  pos: PositionId
  string: 'inner' | 'outer'
  idx: number
  note: FingerNote
}
export function fullScale(key: KeyDef): ScaleStep[] {
  const steps: ScaleStep[] = []
  for (const pos of [1, 2, 3, 4, 5] as PositionId[]) {
    for (const string of ['inner', 'outer'] as const) {
      positionNotes(key, string, pos).forEach((note, idx) => {
        steps.push({ pos, string, idx, note })
      })
    }
  }
  steps.sort((a, b) => a.note.freq - b.note.freq)
  // 去掉换把/换弦处的重复音（频率差小于 1 Hz 视为同音）
  return steps.filter((s, i) => i === 0 || s.note.freq - steps[i - 1].note.freq > 1)
}

// 兼容旧调用：第一把位
export function firstPosition(key: KeyDef): { inner: FingerNote[]; outer: FingerNote[] } {
  return { inner: positionNotes(key, 'inner', 1), outer: positionNotes(key, 'outer', 1) }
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
