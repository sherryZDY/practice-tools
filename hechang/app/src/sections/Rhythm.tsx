import { useCallback, useEffect, useRef, useState } from 'react'
import { Hand, Play, Square, Timer } from 'lucide-react'
import { getCtx, playClick, playCheer } from '@/lib/audio'

const PRESETS = [
  { label: '慢板走路', bpm: 66 },
  { label: '行板散步', bpm: 92 },
  { label: '中板唱歌', bpm: 108 },
  { label: '快板跑步', bpm: 132 },
] as const
const METERS = [
  { label: '2/4', beats: 2 },
  { label: '3/4', beats: 3 },
  { label: '4/4', beats: 4 },
] as const

type TapVerdict = { text: string; good: boolean }

export default function Rhythm() {
  const [bpm, setBpm] = useState(92)
  const [beats, setBeats] = useState(4)
  const [running, setRunning] = useState(false)
  const [currentBeat, setCurrentBeat] = useState(-1)
  const [challenge, setChallenge] = useState(false)
  const [verdict, setVerdict] = useState<TapVerdict | null>(null)
  const [stats, setStats] = useState({ good: 0, total: 0 })

  const beatTimesRef = useRef<number[]>([]) // AudioContext 时间轴上的拍点
  const timerRef = useRef(0)
  const rafRef = useRef(0)
  const nextBeatRef = useRef(0)
  const verdictTimerRef = useRef(0)

  const stop = useCallback(() => {
    window.clearInterval(timerRef.current)
    cancelAnimationFrame(rafRef.current)
    beatTimesRef.current = []
    setRunning(false)
    setCurrentBeat(-1)
    setChallenge(false)
    setVerdict(null)
  }, [])

  useEffect(() => () => stop(), [stop])

  const start = () => {
    const ac = getCtx()
    const interval = 60 / bpm
    let beatIdx = 0
    let nextTime = ac.currentTime + 0.15
    beatTimesRef.current = []
    nextBeatRef.current = 0

    // 前视调度：每 25ms 检查，提前 0.12s 排入咔哒声
    timerRef.current = window.setInterval(() => {
      while (nextTime < ac.currentTime + 0.12) {
        playClick(beatIdx % beats === 0, nextTime)
        beatTimesRef.current.push(nextTime)
        if (beatTimesRef.current.length > 64) beatTimesRef.current.shift()
        nextTime += interval
        beatIdx++
      }
    }, 25)

    // 视觉同步
    const loop = () => {
      const now = ac.currentTime
      const times = beatTimesRef.current
      let cur = -1
      for (let i = 0; i < times.length; i++) {
        if (times[i] <= now + 0.03) cur = i
        else break
      }
      setCurrentBeat(cur >= 0 ? cur % beats : -1)
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    setRunning(true)
    setStats({ good: 0, total: 0 })
  }

  const tap = () => {
    if (!running || !challenge) return
    const ac = getCtx()
    const now = ac.currentTime
    const times = beatTimesRef.current
    let best = Infinity
    for (const t of times) best = Math.min(best, Math.abs(t - now))
    const signed = times.reduce((acc, t) => (Math.abs(t - now) === best ? t - now : acc), 0)
    let v: TapVerdict
    if (best < 0.08) v = { text: '太准了！', good: true }
    else if (best < 0.16) v = { text: signed > 0 ? '早了一点点' : '晚了一点点', good: false }
    else v = { text: '哎呀，跑偏啦', good: false }
    setVerdict(v)
    setStats((s) => ({ good: s.good + (v.good ? 1 : 0), total: s.total + 1 }))
    if (v.good && (stats.total + 1) % 8 === 0) playCheer()
    window.clearTimeout(verdictTimerRef.current)
    verdictTimerRef.current = window.setTimeout(() => setVerdict(null), 700)
  }

  return (
    <div className="space-y-6">
      <div className="sticker p-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="pill-tag" style={{ background: 'var(--sunny)' }}>
            <Timer size={14} /> 节拍器
          </span>
          <h3 className="font-display text-lg">选好速度，跟我哒哒哒</h3>
        </div>
        <p className="text-sm mb-4" style={{ opacity: 0.7 }}>
          合唱时最重要的事：大家一起踩在同一个拍点上！
        </p>

        {/* 拍点指示灯 */}
        <div className="flex items-center justify-center gap-4 mb-5" aria-hidden>
          {Array.from({ length: beats }, (_, i) => {
            const on = i === currentBeat
            const isDown = i === 0
            return (
              <div
                key={i}
                className="rounded-full border-[2.5px] transition-all duration-75"
                style={{
                  width: isDown ? 56 : 44,
                  height: isDown ? 56 : 44,
                  borderColor: 'var(--ink)',
                  background: on ? (isDown ? 'var(--salmon)' : 'var(--sunny)') : '#fffdf9',
                  transform: on ? 'scale(1.18)' : 'scale(1)',
                  boxShadow: '2px 3px 0 rgba(86,62,121,0.9)',
                }}
              />
            )
          })}
        </div>
        <p className="text-center text-xs mb-4" style={{ opacity: 0.6 }}>大圆点是每小节的第一拍（强拍）</p>

        {/* 速度 */}
        <div className="flex items-center gap-4 mb-4">
          <span className="font-display text-2xl w-24 text-center sticker-sm py-1" style={{ background: 'var(--sunny)' }}>
            {bpm}
          </span>
          <input
            type="range"
            min={40}
            max={160}
            value={bpm}
            onChange={(e) => { setBpm(Number(e.target.value)); if (running) { stop(); } }}
            className="flex-1 accent-[#563e79] h-3"
            aria-label="速度（每分钟拍数）"
          />
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              className="btn-chunky !min-h-[44px] !py-1 !px-3 text-sm"
              style={bpm === p.bpm ? { background: 'var(--sunny)' } : undefined}
              onClick={() => { setBpm(p.bpm); if (running) stop() }}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* 拍号 */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <span className="text-sm font-bold">拍号：</span>
          {METERS.map((m) => (
            <button
              key={m.label}
              className="btn-chunky !min-h-[44px] !py-1 !px-4 text-sm"
              style={beats === m.beats ? { background: 'var(--sunny)' } : undefined}
              onClick={() => { setBeats(m.beats); if (running) stop() }}
              aria-pressed={beats === m.beats}
            >
              {m.label} 拍
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          {!running ? (
            <button className="btn-chunky is-primary" onClick={start}>
              <Play size={18} /> 开始打拍
            </button>
          ) : (
            <button className="btn-chunky" style={{ background: 'var(--coral)' }} onClick={stop}>
              <Square size={16} fill="currentColor" /> 停下来
            </button>
          )}
          <button
            className="btn-chunky"
            disabled={!running}
            style={challenge ? { background: 'var(--sage)', color: '#fffdf9' } : undefined}
            onClick={() => { setChallenge((c) => !c); setVerdict(null); setStats({ good: 0, total: 0 }) }}
            aria-pressed={challenge}
          >
            <Hand size={18} /> {challenge ? '退出跟拍挑战' : '跟拍挑战'}
          </button>
        </div>
      </div>

      {/* 跟拍挑战区 */}
      {running && challenge && (
        <div className="sticker p-5 text-center">
          <h3 className="font-display text-lg mb-2">听到「哒」就拍下去！</h3>
          <p className="text-sm mb-4" style={{ opacity: 0.7 }}>跟着节拍器按下面的大手掌，越准越棒。</p>
          <button
            className="btn-chunky !rounded-[32px] mx-auto !min-h-[120px] !px-12 text-2xl font-display"
            style={{ background: 'var(--sunny)' }}
            onClick={tap}
          >
            <Hand size={36} /> 拍！
          </button>
          <div className="mt-4 min-h-[2.5rem] flex items-center justify-center">
            {verdict && (
              <span
                className="animate-star-pop sticker-sm inline-block px-5 py-1.5 font-display text-lg"
                style={{ background: verdict.good ? 'var(--sage)' : 'var(--coral)', color: verdict.good ? '#fffdf9' : 'var(--ink)' }}
                role="status"
              >
                {verdict.text}
              </span>
            )}
          </div>
          {stats.total > 0 && (
            <p className="text-sm font-bold">
              拍了 {stats.total} 次，踩准 {stats.good} 次
              {stats.total >= 8 && stats.good / stats.total >= 0.7 ? '，小小节拍大师就是你！' : '，继续加油！'}
            </p>
          )}
        </div>
      )}

      <div className="sticker-sm p-4 text-sm" style={{ background: 'var(--sunny)' }}>
        <strong>小秘诀：</strong>先用脚轻轻点地，跟着点声一起动，身体记住了拍子，唱歌就不容易越唱越快啦。
      </div>
    </div>
  )
}
