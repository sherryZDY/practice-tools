// 乐理基础：音名、唱名、频率换算、音分计算

export const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const
// 降号写法（用于降号调）
export const NOTE_NAMES_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'] as const
// 固定唱名（含升降音）
export const SOLFEGE = ['do', 'do♯', 're', 're♯', 'mi', 'fa', 'fa♯', 'sol', 'sol♯', 'la', 'la♯', 'si'] as const
// 自然音阶唱名（调号里的 do re mi）
export const SCALE_SOLFEGE = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'] as const
// 大调音阶的半音步进
export const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11] as const
// 升号顺序 / 降号顺序（按唱名）
export const SHARP_ORDER = ['fa♯', 'do♯', 'sol♯', 're♯', 'la♯', 'mi♯', 'si♯'] as const
export const FLAT_ORDER = ['si♭', 'mi♭', 'la♭', 're♭', 'sol♭', 'do♭', 'fa♭'] as const

export interface KeyInfo {
  id: string
  label: string // 如 "G 大调"
  tonic: number // 主音的半音序号（C=0）
  tonicLetter: string // 主音字母名 C D E F G A B（用于正确拼写音阶）
  kind: 'sharp' | 'flat' | 'none'
  count: number // 升降号个数
}

/** 全部 15 个大调调号：C + 7 个升号调 + 7 个降号调 */
export const KEYS: KeyInfo[] = [
  { id: 'C', label: 'C 大调', tonic: 0, tonicLetter: 'C', kind: 'none', count: 0 },
  // 升号调
  { id: 'G', label: 'G 大调', tonic: 7, tonicLetter: 'G', kind: 'sharp', count: 1 },
  { id: 'D', label: 'D 大调', tonic: 2, tonicLetter: 'D', kind: 'sharp', count: 2 },
  { id: 'A', label: 'A 大调', tonic: 9, tonicLetter: 'A', kind: 'sharp', count: 3 },
  { id: 'E', label: 'E 大调', tonic: 4, tonicLetter: 'E', kind: 'sharp', count: 4 },
  { id: 'B', label: 'B 大调', tonic: 11, tonicLetter: 'B', kind: 'sharp', count: 5 },
  { id: 'F#', label: 'F♯ 大调', tonic: 6, tonicLetter: 'F', kind: 'sharp', count: 6 },
  { id: 'C#', label: 'C♯ 大调', tonic: 1, tonicLetter: 'C', kind: 'sharp', count: 7 },
  // 降号调
  { id: 'F', label: 'F 大调', tonic: 5, tonicLetter: 'F', kind: 'flat', count: 1 },
  { id: 'Bb', label: '♭B 大调', tonic: 10, tonicLetter: 'B', kind: 'flat', count: 2 },
  { id: 'Eb', label: '♭E 大调', tonic: 3, tonicLetter: 'E', kind: 'flat', count: 3 },
  { id: 'Ab', label: '♭A 大调', tonic: 8, tonicLetter: 'A', kind: 'flat', count: 4 },
  { id: 'Db', label: '♭D 大调', tonic: 1, tonicLetter: 'D', kind: 'flat', count: 5 },
  { id: 'Gb', label: '♭G 大调', tonic: 6, tonicLetter: 'G', kind: 'flat', count: 6 },
  { id: 'Cb', label: '♭C 大调', tonic: 11, tonicLetter: 'C', kind: 'flat', count: 7 },
]

/** 某调号的升降音唱名列表，如 G 大调 -> ['fa♯'] */
export function keyAccidentals(key: KeyInfo): string[] {
  if (key.kind === 'sharp') return SHARP_ORDER.slice(0, key.count) as unknown as string[]
  if (key.kind === 'flat') return FLAT_ORDER.slice(0, key.count) as unknown as string[]
  return []
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const
const LETTER_SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

export interface ScaleNote {
  midi: number
  solfege: string // 首调唱名（do…si）
  name: string // 固定调音名（按调号正确拼写，如 E♯、F♭）
  accidental: boolean // 是否带升降记号
}

/** 某调号一级到八级的音，按调号正确拼写（F♯ 大调有 E♯，♭C 大调有 F♭） */
export function keyScale(key: KeyInfo, baseOctave = 4): ScaleNote[] {
  const start = (baseOctave + 1) * 12 + key.tonic // C4=60 基准
  const tonicLetterIdx = LETTERS.indexOf(key.tonicLetter as (typeof LETTERS)[number])
  return [...MAJOR_STEPS, 12].map((step, i) => {
    const midi = start + step
    const cls = ((midi % 12) + 12) % 12
    const letter = LETTERS[(tonicLetterIdx + i) % 7]
    let diff = (cls - LETTER_SEMI[letter] + 12) % 12 // 0 自然, 1 升, 11 降
    if (diff > 6) diff -= 12
    const acc = diff === 1 ? '♯' : diff === -1 ? '♭' : ''
    return {
      midi,
      solfege: SCALE_SOLFEGE[i % 7],
      name: `${letter}${acc}`,
      accidental: acc !== '',
    }
  })
}

/** 频率 -> MIDI 音高（小数） */
export function freqToMidi(freq: number): number {
  return 69 + 12 * Math.log2(freq / 440)
}

/** MIDI 音高 -> 频率 */
export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

/** 频率 -> { 最近的 MIDI 整数, 偏差音分 } */
export function freqToNote(freq: number): { midi: number; cents: number } {
  const exact = freqToMidi(freq)
  const midi = Math.round(exact)
  return { midi, cents: Math.round((exact - midi) * 100) }
}

/** MIDI -> 显示名，如 "do (C4)" 的组成部分 */
export function midiInfo(midi: number): { name: string; octave: number; solfege: string } {
  const idx = ((midi % 12) + 12) % 12
  return {
    name: NOTE_NAMES[idx],
    octave: Math.floor(midi / 12) - 1,
    solfege: SOLFEGE[idx],
  }
}

/** 儿童合唱常用音域：C4(60) — B5(83) 的全部半音（含升降音） */
export const KIDS_RANGE = Array.from({ length: 24 }, (_, i) => 60 + i)
