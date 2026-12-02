// 实时音高检测：自相关算法（autocorrelation），适合拉弦乐器的稳定基频
export function autoCorrelate(buf: Float32Array, sampleRate: number): number {
  let SIZE = buf.length
  let rms = 0
  for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i]
  rms = Math.sqrt(rms / SIZE)
  if (rms < 0.012) return -1 // 太安静，认为没有声音

  // 裁掉两头低于阈值的部分，减少噪声干扰
  let r1 = 0
  let r2 = SIZE - 1
  const thres = 0.2
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buf[i]) < thres) { r1 = i; break }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break }
  }
  const b = buf.slice(r1, r2)
  SIZE = b.length
  if (SIZE < 64) return -1

  const c = new Array<number>(SIZE).fill(0)
  for (let i = 0; i < SIZE; i++) {
    for (let j = 0; j < SIZE - i; j++) c[i] += b[i] * b[i + j]
  }
  let d = 0
  while (d < SIZE - 1 && c[d] > c[d + 1]) d++
  let maxval = -1
  let maxpos = -1
  for (let i = d; i < SIZE; i++) {
    if (c[i] > maxval) { maxval = c[i]; maxpos = i }
  }
  if (maxpos <= 0) return -1
  let T0 = maxpos
  // 抛物线插值提高精度
  const x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1]
  const a = (x1 + x3 - 2 * x2) / 2
  const bb = (x3 - x1) / 2
  if (a) T0 = T0 - bb / (2 * a)
  return sampleRate / T0
}

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

export interface NoteInfo {
  name: string      // 如 D4
  midi: number
  cents: number     // 相对最近音名的音分偏差 (-50 ~ +50)
  freq: number
}

export function freqToNote(freq: number): NoteInfo | null {
  if (freq <= 0 || !isFinite(freq)) return null
  const midi = Math.round(69 + 12 * Math.log2(freq / 440))
  const refFreq = 440 * Math.pow(2, (midi - 69) / 12)
  const cents = Math.round(1200 * Math.log2(freq / refFreq))
  const name = NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1)
  return { name, midi, cents, freq }
}

// 相对目标频率的音分偏差
export function centsToTarget(freq: number, target: number): number {
  return Math.round(1200 * Math.log2(freq / target))
}
