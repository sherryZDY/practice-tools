import { useEffect, useRef, useState } from 'react'
import { Play, Square, Minus, Plus, Hand } from 'lucide-react'
import { Metronome } from '@/lib/metronome'
import { getAudioCtx } from '@/lib/erhu'

const TEMPO_PRESETS = [
  { name: '慢板', bpm: 52 },
  { name: '行板', bpm: 66 },
  { name: '中板', bpm: 96 },
  { name: '快板', bpm: 132 },
]
const TIME_SIGS = [2, 3, 4]

export default function MetronomeSection() {
  const [bpm, setBpm] = useState(80)
  const [beats, setBeats] = useState(2) // 二胡入门常用 2/4
  const [playing, setPlaying] = useState(false)
  const [currentBeat, setCurrentBeat] = useState(-1)
  const engineRef = useRef<Metronome | null>(null)
  const pendulumRef = useRef<HTMLDivElement>(null)
  const animRef = useRef<Animation | null>(null)
  const tapTimesRef = useRef<number[]>([])

  if (!engineRef.current) {
    engineRef.current = new Metronome()
    engineRef.current.onBeat = (beat, time) => {
      // 与共享 AudioContext 的时钟对齐，把视觉反馈排到发声的那一刻
      const delay = Math.max(0, (time - getAudioCtx().currentTime) * 1000)
      window.setTimeout(() => {
        setCurrentBeat(beat)
        swing()
      }, delay)
    }
  }

  function swing() {
    const el = pendulumRef.current
    if (!el || !engineRef.current) return
    const half = (60 / engineRef.current.bpm) * 1000
    animRef.current?.cancel()
    const anim = el.animate(
      [{ transform: 'rotate(24deg)' }, { transform: 'rotate(-24deg)' }],
      { duration: half * 2, iterations: Infinity, easing: 'cubic-bezier(0.45, 0, 0.55, 1)', direction: 'alternate' },
    )
    animRef.current = anim
  }

  const toggle = () => {
    const m = engineRef.current!
    if (playing) {
      m.stop()
      setPlaying(false)
      setCurrentBeat(-1)
      animRef.current?.cancel()
    } else {
      m.bpm = bpm
      m.beatsPerBar = beats
      getAudioCtx() // 确保时钟已启动
      m.start()
      setPlaying(true)
    }
  }

  useEffect(() => {
    const m = engineRef.current!
    m.bpm = bpm
    m.beatsPerBar = beats
  }, [bpm, beats])

  useEffect(
    () => () => {
      engineRef.current?.stop()
      animRef.current?.cancel()
    },
    [],
  )

  const tap = () => {
    const now = performance.now()
    const arr = tapTimesRef.current.filter((t) => now - t < 2500)
    arr.push(now)
    tapTimesRef.current = arr
    if (arr.length >= 3) {
      const intervals = arr.slice(1).map((t, i) => t - arr[i])
      const avg = intervals.reduce((s, v) => s + v, 0) / intervals.length
      const b = Math.round(60000 / avg)
      if (b >= 40 && b <= 208) setBpm(b)
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* 摆锤 */}
      <div className="sticker tilt-r p-6">
        <div className="relative h-44 flex items-end justify-center overflow-hidden" aria-hidden>
          <div className="absolute bottom-0 w-64 h-32 rounded-t-full border-2 border-foreground/20 bg-secondary/40" />
          <div ref={pendulumRef} className="absolute bottom-2 origin-bottom" style={{ transform: 'rotate(0deg)' }}>
            <div className="w-1.5 h-32 bg-foreground rounded-full mx-auto" />
            <div
              className="w-9 h-9 -ml-[15px] rounded-full border-2 border-foreground"
              style={{ background: 'linear-gradient(135deg, hsl(var(--tool-metro)), hsl(var(--tool-metro-deep)))' }}
            />
          </div>
          <div className="absolute bottom-0 w-4 h-4 rounded-full bg-foreground" />
        </div>

        {/* 拍点指示 */}
        <div className="flex justify-center gap-3 mt-4" aria-label={`当前第 ${currentBeat + 1} 拍`}>
          {Array.from({ length: beats }).map((_, i) => (
            <div
              key={i}
              className="rounded-full border-2 border-foreground transition-all duration-100"
              style={{
                width: i === 0 ? 22 : 16,
                height: i === 0 ? 22 : 16,
                background:
                  playing && currentBeat === i
                    ? i === 0
                      ? 'hsl(var(--tool-metro-deep))'
                      : 'hsl(var(--tool-metro))'
                    : 'transparent',
                transform: playing && currentBeat === i ? 'scale(1.25)' : 'scale(1)',
              }}
            />
          ))}
        </div>

        {/* BPM 显示 */}
        <div className="text-center mt-4">
          <div className="font-display text-6xl tabular-nums" aria-live="polite">{bpm}</div>
          <div className="text-muted-foreground text-sm">
            {TEMPO_PRESETS.find((p) => p.bpm === bpm)?.name ??
              (bpm < 60 ? '慢板' : bpm < 88 ? '行板' : bpm < 120 ? '中板' : '快板')}
            {' · '}{beats}/4 拍
          </div>
        </div>
      </div>

      {/* 速度控制 */}
      <div className="flex items-center gap-3">
        <button onClick={() => setBpm((b) => Math.max(40, b - 1))} className="pill-btn bg-card min-w-[52px] px-0" aria-label="减慢速度">
          <Minus className="w-5 h-5" aria-hidden />
        </button>
        <input
          type="range"
          min={40}
          max={208}
          value={bpm}
          onChange={(e) => setBpm(Number(e.target.value))}
          className="flex-1 h-12 accent-[hsl(var(--tool-metro-deep))] cursor-pointer"
          aria-label="速度（BPM）"
        />
        <button onClick={() => setBpm((b) => Math.min(208, b + 1))} className="pill-btn bg-card min-w-[52px] px-0" aria-label="加快速度">
          <Plus className="w-5 h-5" aria-hidden />
        </button>
      </div>

      {/* 预设速度 */}
      <div className="flex flex-wrap gap-2 justify-center">
        {TEMPO_PRESETS.map((p) => (
          <button
            key={p.name}
            onClick={() => setBpm(p.bpm)}
            aria-pressed={bpm === p.bpm}
            className={`rounded-full border-2 px-4 py-2 min-h-[44px] font-display transition-all duration-150 ${
              bpm === p.bpm ? 'bg-foreground text-primary-foreground border-foreground' : 'bg-card border-foreground/60 hover:border-foreground'
            }`}
          >
            {p.name} {p.bpm}
          </button>
        ))}
        <button onClick={tap} className="pill-btn bg-card px-4 min-h-[44px] text-base">
          <Hand className="w-4 h-4" aria-hidden /> 点我测速
        </button>
      </div>

      {/* 拍号 */}
      <div className="flex gap-2 justify-center" role="radiogroup" aria-label="拍号">
        {TIME_SIGS.map((n) => (
          <button
            key={n}
            role="radio"
            aria-checked={beats === n}
            onClick={() => setBeats(n)}
            className={`rounded-2xl border-2 px-5 py-2 min-h-[44px] font-display transition-all duration-150 ${
              beats === n ? 'bg-foreground text-primary-foreground border-foreground' : 'bg-card border-foreground/60 hover:border-foreground'
            }`}
          >
            {n}/4
          </button>
        ))}
      </div>

      <button
        onClick={toggle}
        className="pill-btn text-white w-full text-2xl min-h-[64px]"
        style={{ background: playing ? 'hsl(var(--destructive))' : 'linear-gradient(135deg, hsl(var(--tool-metro)), hsl(var(--tool-metro-deep)))' }}
      >
        {playing ? <Square className="w-6 h-6" aria-hidden /> : <Play className="w-6 h-6" aria-hidden />}
        {playing ? '停 下' : '开 始'}
      </button>

      <p className="text-center text-sm text-muted-foreground">
        小提示：先跟着节拍器空弦运弓，一拍打一下；练曲子时从慢板开始，拉稳了再加速。
      </p>
    </div>
  )
}
