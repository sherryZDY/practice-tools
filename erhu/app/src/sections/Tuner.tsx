import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Volume2, Target } from 'lucide-react'
import { autoCorrelate, centsToTarget } from '@/lib/pitch'
import { INNER_OPEN_FREQ, OUTER_OPEN_FREQ, BASE_A4, PITCH_RATIO, playErhuTone } from '@/lib/erhu'

type Mode = 'tune' | 'practice'

interface Target {
  label: string
  sub: string
  freq: number
}

const TUNE_TARGETS: Target[] = [
  { label: '内弦 D', sub: `do · ${INNER_OPEN_FREQ.toFixed(2)} Hz`, freq: INNER_OPEN_FREQ },
  { label: '外弦 A', sub: `sol · ${OUTER_OPEN_FREQ.toFixed(2)} Hz`, freq: OUTER_OPEN_FREQ },
]

// 以 440 为基准的音名频率 × 当前标准音比例
const f = (base440: number) => base440 * PITCH_RATIO

const PRACTICE_TARGETS: Target[] = [
  { label: 'D4', sub: '内弦空弦', freq: f(293.66) },
  { label: 'E4', sub: '内弦一指', freq: f(329.63) },
  { label: 'F♯4', sub: '内弦二指', freq: f(369.99) },
  { label: 'G4', sub: '内弦三指', freq: f(392.0) },
  { label: 'A4', sub: '内弦四指 / 外弦空弦', freq: f(440.0) },
  { label: 'B4', sub: '外弦一指', freq: f(493.88) },
  { label: 'C♯5', sub: '外弦二指', freq: f(554.37) },
  { label: 'D5', sub: '外弦三指', freq: f(587.33) },
  { label: 'E5', sub: '外弦四指', freq: f(659.26) },
]

export default function Tuner() {
  const [mode, setMode] = useState<Mode>('tune')
  const [targetIdx, setTargetIdx] = useState(0)
  const [listening, setListening] = useState(false)
  const [cents, setCents] = useState<number | null>(null)
  const [heardFreq, setHeardFreq] = useState<number | null>(null)
  const [micError, setMicError] = useState<string | null>(null)
  const [holdTime, setHoldTime] = useState(0)
  const [successCount, setSuccessCount] = useState(0)

  const streamRef = useRef<MediaStream | null>(null)
  const acRef = useRef<AudioContext | null>(null)
  const rafRef = useRef<number>(0)
  const targetRef = useRef(TUNE_TARGETS[0].freq)
  const holdRef = useRef(0)
  const countedRef = useRef(false)
  const lastTickRef = useRef(0)

  const targets = mode === 'tune' ? TUNE_TARGETS : PRACTICE_TARGETS
  const target = targets[Math.min(targetIdx, targets.length - 1)]
  targetRef.current = target.freq

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    void acRef.current?.close().catch(() => undefined)
    acRef.current = null
    setListening(false)
    setCents(null)
    setHeardFreq(null)
  }, [])

  useEffect(() => stop, [stop])

  const start = async () => {
    setMicError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      streamRef.current = stream
      const ac = new AudioContext()
      acRef.current = ac
      const src = ac.createMediaStreamSource(stream)
      const analyser = ac.createAnalyser()
      analyser.fftSize = 2048
      src.connect(analyser)
      const buf = new Float32Array(analyser.fftSize)
      setListening(true)
      lastTickRef.current = performance.now()

      const loop = () => {
        analyser.getFloatTimeDomainData(buf)
        const freq = autoCorrelate(buf, ac.sampleRate)
        if (freq > 60 && freq < 2000) {
          const c = centsToTarget(freq, targetRef.current)
          if (Math.abs(c) <= 100) {
            setCents(c)
            setHeardFreq(freq)
            const now = performance.now()
            if (Math.abs(c) <= 10) {
              holdRef.current += now - lastTickRef.current
              if (holdRef.current >= 3000 && !countedRef.current) {
                countedRef.current = true
                setSuccessCount((n) => n + 1)
              }
              setHoldTime(holdRef.current)
            } else {
              holdRef.current = 0
              countedRef.current = false
              setHoldTime(0)
            }
            lastTickRef.current = now
          }
        } else {
          holdRef.current = 0
          countedRef.current = false
          setHoldTime(0)
          lastTickRef.current = performance.now()
        }
        rafRef.current = requestAnimationFrame(loop)
      }
      loop()
    } catch {
      setMicError('无法使用麦克风，请在浏览器设置里允许麦克风权限后再试。')
    }
  }

  const inTune = cents !== null && Math.abs(cents) <= 10
  const close = cents !== null && Math.abs(cents) <= 25

  // 指针角度：-50 ~ +50 音分 → -80° ~ +80°；无信号时停靠在左侧
  const angle = cents === null ? -85 : Math.max(-80, Math.min(80, (cents / 50) * 80))

  return (
    <div className="space-y-6">
      {/* 模式切换 */}
      <div className="flex gap-2 justify-center" role="tablist" aria-label="调音模式">
        {([['tune', '调琴弦'], ['practice', '练音准']] as const).map(([m, label]) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => { setMode(m); setTargetIdx(0); holdRef.current = 0; setHoldTime(0) }}
            className={`pill-btn px-5 min-h-[44px] text-base ${
              mode === m ? 'text-white' : 'bg-card'
            }`}
            style={mode === m ? { background: 'linear-gradient(135deg, hsl(var(--tool-tuner)), hsl(var(--tool-tuner-deep)))' } : undefined}
          >
            {m === 'practice' && <Target className="w-4 h-4" aria-hidden />}
            {label}
          </button>
        ))}
      </div>

      {/* 目标音选择 */}
      <div className="flex flex-wrap gap-2 justify-center">
        {targets.map((t, i) => (
          <button
            key={t.label}
            onClick={() => { setTargetIdx(i); holdRef.current = 0; setHoldTime(0) }}
            aria-pressed={i === targetIdx}
            className={`rounded-full border-2 px-4 py-2 min-h-[44px] font-display text-base transition-all duration-150 ${
              i === targetIdx
                ? 'bg-foreground text-primary-foreground border-foreground'
                : 'bg-card border-foreground/60 hover:border-foreground'
            }`}
          >
            {t.label}
            <span className={`block text-xs font-normal leading-tight ${i === targetIdx ? 'opacity-80' : 'text-muted-foreground'}`}>{t.sub}</span>
          </button>
        ))}
      </div>

      {/* 仪表盘 */}
      <div className="sticker tilt-l mx-auto max-w-md p-6 sm:p-8">
        <svg viewBox="0 0 300 170" className="w-full" role="img" aria-label="音准仪表盘">
          {/* 表盘分区 */}
          <path d="M 30 150 A 120 120 0 0 1 270 150" fill="none" stroke="hsl(var(--muted))" strokeWidth="18" strokeLinecap="round" />
          <path d="M 30 150 A 120 120 0 0 1 270 150" fill="none"
            stroke={inTune ? '#6DBA8D' : close ? '#EDC31C' : 'hsl(var(--muted-foreground) / 0.4)'}
            strokeWidth="18" strokeLinecap="round"
            strokeDasharray={`${((Math.abs(cents ?? 50) > 50 ? 0 : 50 - Math.abs(cents ?? 50)) / 50) * 188} 377`}
            style={{ transition: 'stroke 0.15s, stroke-dasharray 0.15s' }}
          />
          {/* 中心刻度 */}
          <line x1="150" y1="18" x2="150" y2="34" stroke="#6DBA8D" strokeWidth="4" strokeLinecap="round" />
          {/* 指针 */}
          <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: '150px 150px', transition: 'transform 0.12s ease-out' }}>
            <line x1="150" y1="150" x2="150" y2="42" stroke="hsl(var(--foreground))" strokeWidth="5" strokeLinecap="round" />
            <circle cx="150" cy="150" r="10" fill="hsl(var(--foreground))" />
          </g>
          <text x="40" y="168" fontSize="13" fill="hsl(var(--muted-foreground))">偏低 ♭</text>
          <text x="228" y="168" fontSize="13" fill="hsl(var(--muted-foreground))">偏高 ♯</text>
        </svg>

        <div className="text-center mt-2" aria-live="polite">
          {listening ? (
            cents !== null ? (
              <div className={inTune ? 'pop' : ''} key={inTune ? 'in' : 'out'}>
                <div className="font-display text-4xl" style={{ color: inTune ? '#47A0A0' : close ? '#E48F15' : 'hsl(var(--foreground))' }}>
                  {inTune ? '真准！' : cents > 0 ? `偏高 ${cents}` : `偏低 ${Math.abs(cents)}`}
                  {!inTune && <span className="text-lg"> 音分</span>}
                </div>
                <div className="text-muted-foreground mt-1 text-sm">
                  听到 {heardFreq?.toFixed(1)} Hz · 目标 {target.freq.toFixed(2)} Hz
                </div>
                {inTune && mode === 'practice' && (
                  <div className="mt-2 font-display text-xl" style={{ color: '#47A0A0' }}>
                    已稳住 {(holdTime / 1000).toFixed(1)} 秒{holdTime >= 3000 && '，太棒了！'}
                  </div>
                )}
              </div>
            ) : (
              <div className="font-display text-2xl text-muted-foreground">拉一个长弓试试……</div>
            )
          ) : (
            <div className="font-display text-2xl text-muted-foreground">
              {mode === 'tune' ? '边拉边拧弦轴，让指针居中' : '先听示范音，再跟着拉准它'}
            </div>
          )}
        </div>

        <div className="flex gap-3 justify-center mt-6">
          <button
            onClick={() => (listening ? stop() : void start())}
            className="pill-btn text-white"
            style={{ background: listening ? 'hsl(var(--destructive))' : 'linear-gradient(135deg, hsl(var(--tool-tuner)), hsl(var(--tool-tuner-deep)))' }}
          >
            {listening ? <MicOff className="w-5 h-5" aria-hidden /> : <Mic className="w-5 h-5" aria-hidden />}
            {listening ? '停止聆听' : '开始聆听'}
          </button>
          <button
            onClick={() => playErhuTone(target.freq, 1.5)}
            className="pill-btn bg-card"
            aria-label={`播放示范音 ${target.label}`}
          >
            <Volume2 className="w-5 h-5" aria-hidden />
            示范音
          </button>
        </div>
        {micError && (
          <p className="mt-4 text-center text-sm rounded-2xl bg-secondary px-4 py-3" role="alert">{micError}</p>
        )}
        {mode === 'practice' && successCount > 0 && (
          <div className="mt-4 flex justify-center" aria-live="polite">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-foreground bg-accent px-4 py-1.5 font-display text-base pop">
              已稳住 3 秒 × {successCount} 次
            </span>
          </div>
        )}
      </div>

      <p className="text-center text-sm text-muted-foreground max-w-md mx-auto">
        当前标准音：A4 = {BASE_A4} Hz。
        {mode === 'tune'
          ? '调弦时拉平稳的长弓，指针在绿色中间区保持几秒就调好拉。'
          : '听到示范音后，在心里哼一下再拉，音分在 ±10 以内并保持 3 秒就算成功！'}
      </p>
    </div>
  )
}
