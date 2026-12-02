// 节拍器引擎：lookahead 调度，保证节奏稳定
import { getAudioCtx, playClick } from './erhu'

export type BeatCallback = (beat: number, time: number, accent: boolean) => void

export class Metronome {
  bpm = 80
  beatsPerBar = 4
  isPlaying = false
  onBeat: BeatCallback | null = null

  private timer: number | null = null
  private nextTime = 0
  private beat = 0

  start(): void {
    if (this.isPlaying) return
    const ac = getAudioCtx()
    this.isPlaying = true
    this.beat = 0
    this.nextTime = ac.currentTime + 0.1
    this.timer = window.setInterval(() => this.tick(), 25)
  }

  stop(): void {
    this.isPlaying = false
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
  }

  private tick(): void {
    const ac = getAudioCtx()
    while (this.nextTime < ac.currentTime + 0.12) {
      const accent = this.beat % this.beatsPerBar === 0
      playClick(accent, this.nextTime)
      this.onBeat?.(this.beat % this.beatsPerBar, this.nextTime, accent)
      this.nextTime += 60 / this.bpm
      this.beat++
    }
  }
}
